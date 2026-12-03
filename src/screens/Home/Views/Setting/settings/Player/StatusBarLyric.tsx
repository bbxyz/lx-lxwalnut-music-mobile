import { memo, useEffect, useState } from 'react'
import { AppState, View } from 'react-native'

import SubTitle from '@/screens/Home/Views/Setting/components/SubTitle'
import Button from '@/components/common/Button'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { createStyle, tipDialog } from '@/utils/tools'
import {
  enableStatusBarLyric,
  getStatusBarLyricStatus,
  type StatusBarLyricStatus,
} from '@/core/statusBarLyric'

// 2026-12-03: 状态栏歌词（词幕）设置，移植自 Q-music：仅设置页可见时检查连接状态，
// 不在后台增加轮询。
export default memo(() => {
  const t = useI18n()
  const theme = useTheme()
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<StatusBarLyricStatus>('disabled')
  useEffect(() => {
    let active = true
    const refresh = () => {
      void getStatusBarLyricStatus().then((value) => {
        if (active) setStatus(value)
      })
    }
    refresh()
    const subscription = AppState.addEventListener('change', (state) => {
      if (state == 'active') refresh()
    })
    const timer = setInterval(() => {
      if (AppState.currentState == 'active') refresh()
    }, 3000)
    return () => {
      active = false
      subscription.remove()
      clearInterval(timer)
    }
  }, [])
  const reconnect = async () => {
    setBusy(true)
    try {
      setStatus(await enableStatusBarLyric(true))
    } finally {
      setBusy(false)
    }
  }
  return (
    <SubTitle title={t('status_bar_lyric_title')}>
      <View style={styles.content}>
        <Text size={12} color={theme['c-font-label']}>
          {t(`status_bar_lyric_${status}`)}
        </Text>
        <View style={styles.btns}>
          {status != 'unsupported' && status != 'not_installed' ? (
            <Button
              disabled={busy}
              onPress={() => {
                void reconnect()
              }}
              style={styles.btn}
            >
              <Text size={12}>{t('status_bar_lyric_retry')}</Text>
            </Button>
          ) : null}
          <Button
            onPress={() => {
              void tipDialog({
                title: t('status_bar_lyric_title'),
                message: t('status_bar_lyric_help'),
                btnText: t('ok'),
              })
            }}
            style={styles.btn}
          >
            <Text size={12}>{t('help')}</Text>
          </Button>
        </View>
      </View>
    </SubTitle>
  )
})

const styles = createStyle({
  content: {
    marginTop: 4,
    gap: 8,
  },
  btns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  btn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#8882',
  },
})
