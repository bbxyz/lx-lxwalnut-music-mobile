import { NativeModules } from 'react-native'
import playerState from '@/store/player/state'
import settingState from '@/store/setting/state'
import { getPosition } from '@/plugins/player'
import { isInitialized } from '@/plugins/player'
import { buildStatusBarLyrics } from '@/utils/statusBarLyrics'

// 2026-12-03: 状态栏歌词（词幕 Lyricon Provider），移植自 Q-music 并适配本地播放器：
// 原生模块托管整首时间轴与播放位置推算，不依赖后台 JS 逐行定时器。
export type StatusBarLyricStatus =
  'disabled' | 'connected' | 'waiting' | 'timeout' | 'not_installed' | 'unsupported' | 'unavailable'

const native = NativeModules.StatusBarLyricModule as {
  setEnabled: (enabled: boolean) => Promise<StatusBarLyricStatus>
  getStatus: () => Promise<StatusBarLyricStatus>
  setSong: (
    song: null | {
      id: string
      name: string
      artist: string
      duration: number
      lines: ReturnType<typeof buildStatusBarLyrics>
    }
  ) => Promise<void>
  setPlayback: (playing: boolean, time: number) => Promise<void>
  setOptions: (rate: number, translation: boolean, roma: boolean) => Promise<void>
}

// 自动接入；仅应用退出时停止推送，不依赖设置页或历史开关值。
let active = true
const enabled = () => active
const ignoreError = (error: unknown) => {
  console.warn('Status bar lyrics:', error)
}

// 请求序号用于丢弃过期快照（暂停、连续切歌、歌词清空、退出后）。
let playbackRequest = 0
let songRequest = 0
export const syncStatusBarLyricPlayback = async () => {
  if (!enabled() || !isInitialized()) return
  const request = ++playbackRequest
  const id = playerState.musicInfo.id
  try {
    const [isPlay, time] = await Promise.all([playerState.isPlay, getPosition()])
    if (request != playbackRequest || !enabled() || id != playerState.musicInfo.id) return
    // time=-1 表示未在播放当前曲目，由原生端暂停词幕的时间推算。
    await native.setPlayback(isPlay, isPlay ? time * 1000 : -1)
  } catch (error) {
    ignoreError(error)
  }
}

export const getStatusBarLyricStatus = async (): Promise<StatusBarLyricStatus> =>
  native.getStatus().catch(() => 'unavailable')

export const setStatusBarLyricOptions = () => {
  if (!enabled()) return
  const setting = settingState.setting
  void native
    .setOptions(
      setting['player.playbackRate'],
      setting['player.isShowLyricTranslation'],
      setting['player.isShowLyricRoma']
    )
    .catch(ignoreError)
}

export const setStatusBarLyric = async (lyric: string, translation = '', roma = '') => {
  if (!enabled()) return
  const request = ++songRequest
  playbackRequest++
  const info = playerState.musicInfo
  const duration = playerState.progress.maxPlayTime * 1000
  await native
    .setSong(
      lyric && info.id
        ? {
            id: info.id,
            name: info.name,
            artist: info.singer,
            duration,
            lines: buildStatusBarLyrics(lyric, translation, roma, duration),
          }
        : null
    )
    .then(async () => {
      if (request == songRequest && lyric && info.id) await syncStatusBarLyricPlayback()
    })
    .catch(ignoreError)
}

export const enableStatusBarLyric = async (value: boolean): Promise<StatusBarLyricStatus> => {
  active = value
  playbackRequest++
  songRequest++
  const status = await native.setEnabled(value).catch(() => 'unavailable' as const)
  if (value && active && status != 'unsupported' && status != 'unavailable') {
    setStatusBarLyricOptions()
    const info = playerState.musicInfo
    await setStatusBarLyric(info.lrc ?? '', info.tlrc ?? '', info.rlrc ?? '')
    return getStatusBarLyricStatus()
  }
  return status
}
