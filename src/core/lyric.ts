import {
  play as lrcPlay,
  setLyric as lrcSetLyric,
  pause as lrcPause,
  setPlaybackRate as lrcSetPlaybackRate,
  toggleTranslation as lrcToggleTranslation,
  toggleRoma as lrcToggleRoma,
  init as lrcInit,
} from '@/plugins/lyric'
import {
  playDesktopLyric,
  setDesktopLyric,
  pauseDesktopLyric,
  setDesktopLyricPlaybackRate,
  toggleDesktopLyricTranslation,
  toggleDesktopLyricRoma,
} from '@/core/desktopLyric'
import { getPosition } from '@/plugins/player'
import playerState from '@/store/player/state'
// 2026-12-03: 状态栏歌词（词幕 Provider，参考 Q-music）：歌词与播放状态变化时同步推送。
import {
  setStatusBarLyric,
  syncStatusBarLyricPlayback,
  setStatusBarLyricOptions,
} from './statusBarLyric'

/**
 * init lyric
 */
export const init = async () => {
  return lrcInit()
}

/**
 * set lyric
 * @param lyric lyric str
 * @param translation lyric translation
 */
const handleSetLyric = async (
  lyric: string,
  translation = '',
  romalrc = '',
  wordLyric?: string
) => {
  lrcSetLyric(lyric, translation, romalrc, wordLyric)
  await setDesktopLyric(lyric, translation, romalrc, wordLyric)
  void setStatusBarLyric(lyric, translation, romalrc)
}

/**
 * play lyric
 * @param time play time
 */
export const handlePlay = (time: number) => {
  lrcPlay(time)
  void playDesktopLyric(time)
  void syncStatusBarLyricPlayback()
}

/**
 * pause lyric
 */
export const pause = () => {
  lrcPause()
  void pauseDesktopLyric()
  void syncStatusBarLyricPlayback()
}

/**
 * stop lyric
 */
export const stop = () => {
  void handleSetLyric('')
}

/**
 * set playback rate
 * @param playbackRate playback rate
 */
export const setPlaybackRate = async (playbackRate: number) => {
  lrcSetPlaybackRate(playbackRate)
  await setDesktopLyricPlaybackRate(playbackRate)
  setStatusBarLyricOptions()
  if (playerState.isPlay) {
    setTimeout(() => {
      void getPosition().then((position) => {
        handlePlay(position * 1000)
      })
    })
  }
}

/**
 * toggle show translation
 * @param isShowTranslation is show translation
 */
export const toggleTranslation = async (isShowTranslation: boolean) => {
  lrcToggleTranslation(isShowTranslation)
  await toggleDesktopLyricTranslation(isShowTranslation)
  setStatusBarLyricOptions()
  if (playerState.isPlay) play()
}

/**
 * toggle show roma lyric
 * @param isShowLyricRoma is show roma lyric
 */
export const toggleRoma = async (isShowLyricRoma: boolean) => {
  lrcToggleRoma(isShowLyricRoma)
  await toggleDesktopLyricRoma(isShowLyricRoma)
  setStatusBarLyricOptions()
  if (playerState.isPlay) play()
}

export const play = () => {
  void getPosition().then((position) => {
    handlePlay(position * 1000)
    setTimeout(() => {
      if (!playerState.isPlay) return
      void getPosition().then((pos) => {
        handlePlay(pos * 1000)
      })
    }, 500)
  })
}

export const setLyric = async () => {
  if (!playerState.musicInfo.id) return
  if (playerState.musicInfo.lrc) {
    const tlrc = playerState.musicInfo.tlrc ?? ''
    const rlrc = playerState.musicInfo.rlrc ?? ''
    const lxlrc = playerState.musicInfo.lxlrc ?? ''
    await handleSetLyric(playerState.musicInfo.lrc, tlrc, rlrc, lxlrc)
  }

  if (playerState.isPlay) play()
}
