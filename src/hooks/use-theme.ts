
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';

// Mengambil objek warna sesuai tema perangkat
export function useTheme() {
  const scheme = useColorScheme() ?? 'light';

  return Colors[scheme];
}

// Mengambil warna tertentu berdasarkan tema
export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof typeof Colors.light
) {
  const scheme = useColorScheme() ?? 'light';

  const colorFromProps = props[scheme];

  return colorFromProps ?? Colors[scheme][colorName];
}
