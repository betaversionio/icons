// Type-check only (pnpm type-check): how the generated components are meant to be used.
import { IconProvider, WeatherRain, FilesPdf } from '../dist/index.js';

export const Examples = () => (
  <IconProvider primary="#7C3AED" secondary="#10B981" size={32}>
    <WeatherRain />
    <WeatherRain variant="flat" />
    <WeatherRain size={48} primary="#E11D48" title="Rain" className="icon" onClick={() => {}} />
    <FilesPdf style={{ verticalAlign: 'middle' }} aria-label="PDF" />
  </IconProvider>
);
