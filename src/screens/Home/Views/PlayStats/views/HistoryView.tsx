import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { FlatList, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { createStyle, confirmDialog, toast } from '@/utils/tools'
import { getPlayHistory, savePlayHistory } from '@/utils/data'
import { playOnlineList } from '@/core/list'
import { useSurface } from '@/store/theme/hook'

// 2026-12-03: 播放记录列表（参考 Q-music 播放历史页的数据呈现，复用本仓库
// getPlayHistory 存储）。支持搜索过滤、点击重播（整份过滤结果写入临时列表）、清空。
type HistoryItem = LX.Player.PlayHistoryItem

const formatDateTime = (time: number) => {
  const date = new Date(time)
  const m = `${date.getMonth() + 1}`.padStart(2, '0')
  const d = `${date.getDate()}`.padStart(2, '0')
  const hh = `${date.getHours()}`.padStart(2, '0')
  const mm = `${date.getMinutes()}`.padStart(2, '0')
  return `${m}-${d} ${hh}:${mm}`
}

const formatDuration = (seconds: number) => {
  const m = Math.trunc(seconds / 60)
  const s = Math.trunc(seconds % 60)
  return `${m}:${`${s}`.padStart(2, '0')}`
}

const SOURCE_KEYS = {
  Search: 'play_history_source_search',
  Rec: 'play_history_source_rec',
  Detail: 'play_history_source_detail',
  List: 'play_history_source_list',
} as const satisfies Record<LX.Player.PlayHistorySource, string>

const HistoryView = memo(() => {
  const theme = useTheme()
  const surface = useSurface()
  const t = useI18n()
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      setHistory(await getPlayHistory())
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
    const handler = () => {
      void reload()
    }
    global.app_event.on('playHistoryUpdated', handler)
    return () => {
      global.app_event.off('playHistoryUpdated', handler)
    }
  }, [reload])

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase()
    if (!kw) return history
    return history.filter(
      (item) =>
        item.musicInfo.name.toLowerCase().includes(kw) ||
        (item.musicInfo.singer ?? '').toLowerCase().includes(kw)
    )
  }, [history, keyword])

  const handlePlay = useCallback(
    (index: number) => {
      if (!filtered.length) return
      // 历史记录存的是 MusicInfo，播放链路按在线歌曲处理（meta 同构）。
      void playOnlineList(
        'play_history',
        filtered.map((item) => item.musicInfo) as unknown as LX.Music.MusicInfoOnline[],
        index
      )
    },
    [filtered]
  )

  const handleClear = useCallback(() => {
    void confirmDialog({
      message: t('play_history_clear_tip'),
      cancelButtonText: t('cancel_button_text_2'),
      confirmButtonText: t('confirm_button_text'),
      bgClose: false,
    }).then(async (confirm) => {
      if (!confirm) return
      await savePlayHistory([])
      setHistory([])
      toast(t('play_history_cleared'))
    })
  }, [t])

  const renderItem = useCallback(
    ({ item, index }: { item: HistoryItem; index: number }) => (
      <TouchableOpacity
        style={[styles.item, { borderBottomColor: surface.border }]}
        activeOpacity={0.6}
        onPress={() => handlePlay(index)}
        accessibilityRole="button"
        accessibilityLabel={item.musicInfo.name}
      >
        <View style={styles.itemMain}>
          <Text numberOfLines={1} size={14}>
            {item.musicInfo.name}
          </Text>
          <Text numberOfLines={1} size={11} color={theme['c-font-label']} style={styles.itemSub}>
            {item.musicInfo.singer ?? ''} ·{' '}
            {t(SOURCE_KEYS[item.source] ?? 'play_history_source_list')}
          </Text>
        </View>
        <View style={styles.itemMeta}>
          <Text size={11} color={theme['c-font-label']}>
            {formatDateTime(item.playedAt)}
          </Text>
          <Text size={11} color={theme['c-font-label']} style={styles.itemDuration}>
            {formatDuration(item.playTime)}
          </Text>
        </View>
      </TouchableOpacity>
    ),
    [handlePlay, surface.border, t, theme]
  )

  return (
    <View style={styles.container}>
      <View style={[styles.searchBox, { backgroundColor: theme['c-primary-input-background'] }]}>
        <TextInput
          style={[styles.searchInput, { color: theme['c-font'] }]}
          value={keyword}
          onChangeText={setKeyword}
          placeholder={t('play_history_search_tip')}
          placeholderTextColor={theme['c-font-label']}
        />
        {keyword ? (
          <TouchableOpacity onPress={() => setKeyword('')} style={styles.searchClear}>
            <Text size={12} color={theme['c-font-label']}>
              ✕
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={styles.toolbar}>
        <Text size={11} color={theme['c-font-label']}>
          {t('play_history_count', { num: filtered.length })}
        </Text>
        <TouchableOpacity onPress={handleClear} accessibilityRole="button">
          <Text size={11} color={theme['c-font-label']}>
            {t('play_history_clear')}
          </Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={filtered}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={16}
        windowSize={6}
        ListEmptyComponent={
          loading ? null : (
            <Text size={13} color={theme['c-font-label']} style={styles.empty}>
              {t('play_history_empty')}
            </Text>
          )
        }
      />
    </View>
  )
})

const styles = createStyle({
  container: {
    flex: 1,
    paddingHorizontal: 14,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 36,
    marginTop: 6,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
    fontSize: 13,
  },
  searchClear: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  itemMain: {
    flex: 1,
    minWidth: 0,
    marginRight: 10,
  },
  itemSub: {
    marginTop: 3,
  },
  itemMeta: {
    alignItems: 'flex-end',
  },
  itemDuration: {
    marginTop: 3,
  },
  empty: {
    textAlign: 'center',
    paddingTop: 40,
  },
})

export default HistoryView
