import { iconMarkup, type Icon, type IconVariant } from '@betaversion/icons';
import { cn } from '@icons/ui/lib/utils';

/** Inline SVG coloured through --icon-primary / --icon-secondary on any ancestor.
 *  dangerouslySetInnerHTML is fine only because the markup comes from our own library. */
export function IconView({ icon, variant = '3d', className }: { icon: Icon; variant?: IconVariant; className?: string }) {
  return (
    <div role="img" aria-label={icon.name} className={cn('icon', className)} dangerouslySetInnerHTML={{ __html: iconMarkup(icon, variant) }} />
  );
}
