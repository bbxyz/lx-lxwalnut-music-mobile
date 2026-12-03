/**
 * 2026-12-03: local, in-app change log for this build. The version modal used to show
 * only the upstream 26.11.28 notes fetched from GitHub; this records what this fork
 * actually changed, newest first. Kept in source so every build carries it.
 */
export interface LocalChangeLogEntry {
  version: string
  date: string
  items: string[]
}

export const LOCAL_CHANGE_LOG: LocalChangeLogEntry[] = [
  {
    version: '26.12.12',
    date: '2026-12-03',
    items: [
      '播放记录：听歌统计新增“记录”标签，可搜索、重播、清空',
      '状态栏歌词：内置词幕 Provider，播放歌词/进度自动同步（需在词幕中授权）',
      '音乐音源：支持从下载地址自动更新，网络安装的音源自动记录来源',
      '搜索联想框：磨砂玻璃效果，不透明度可在主题设置中调节（默认 50%）',
      '切歌时播放条标题轻微淡入，尊重系统“减少动画”设置',
      '定时关闭：改为居中对话框，含 10/20/30/60 分钟快捷按钮',
      '搜索联想：全平台可用（酷我热词优先，失败回退当前平台），修复切平台后不联想',
      '构建仅限 arm64-v8a / release；仅显示真实构建时间',
    ],
  },
]

export default LOCAL_CHANGE_LOG
