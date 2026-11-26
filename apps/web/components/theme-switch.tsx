'use client';

import { Monitor, Moon, Sun1 } from 'iconsax-react';
import { useTheme } from 'next-themes';
import { Segmented } from '@/components/segmented';
import { useMounted } from '@/lib/use-media';

export function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  // The theme is only known in the browser; render a neutral state until then.
  const mounted = useMounted();
  const current = mounted ? (theme ?? 'system') : '';
  const icon = (value: string, Icon: typeof Sun1) => <Icon color="currentColor" variant={current === value ? 'Bold' : 'Linear'} />;
  return (
    <Segmented
      label="Theme"
      className="w-auto"
      value={current}
      onChange={setTheme}
      options={[
        { value: 'light', label: icon('light', Sun1), title: 'Light' },
        { value: 'dark', label: icon('dark', Moon), title: 'Dark' },
        { value: 'system', label: icon('system', Monitor), title: 'System' },
      ]}
    />
  );
}
