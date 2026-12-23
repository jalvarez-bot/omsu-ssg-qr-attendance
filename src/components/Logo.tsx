export function Logo({ size = 48, className = '' }: { size?: number; className?: string }) {
  return <img src="/ssg-logo.png" alt="OMSU Supreme Student Government – San Jose Campus" width={size} height={size} className={`shrink-0 object-contain ${className}`} style={{ width: size, height: size }} />
}
