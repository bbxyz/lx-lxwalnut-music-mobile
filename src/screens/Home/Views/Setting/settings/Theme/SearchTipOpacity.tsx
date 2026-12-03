import { memo } from 'react'

import SliderSettingItem from '@/components/setting/SliderSettingItem'

const OPACITY_MIN = 0
const OPACITY_MAX = 100

/**
 * Frosted-glass tint opacity of the search suggestion dropdown.
 * 100 = fully opaque popup (blur layer skipped), 0 = pure frosted glass with no tint.
 */
export default memo(() => (
  <SliderSettingItem
    settingKey="theme.searchTipOpacity"
    title="setting_basic_theme_search_tip_opacity"
    min={OPACITY_MIN}
    max={OPACITY_MAX}
    step={1}
    fallback={OPACITY_MAX}
    formatValue={(value) => `${value}%`}
  />
))
