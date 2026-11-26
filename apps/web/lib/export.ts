import { iconSvg, type Icon, type IconVariant } from '@betaversion/icons';

export function download(name: string, blob: Blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export const bakedSvg = (icon: Icon, primary: string, secondary: string, variant: IconVariant = '3d') => iconSvg(icon, primary, secondary, variant);

/** The icon as a transparent PNG of `size` px, with its colours baked in. */
export async function toPng(icon: Icon, primary: string, secondary: string, size: number, variant: IconVariant = '3d'): Promise<Blob> {
  const svg = bakedSvg(icon, primary, secondary, variant).replace('<svg ', `<svg width="${size}" height="${size}" `);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  canvas.getContext('2d')!.drawImage(img, 0, 0, size, size);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png'));
}
