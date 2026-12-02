interface SaxillioEmblemProps {
  className?: string;
  size?: number;
}

export function SaxillioEmblem({ className = '', size = 56 }: SaxillioEmblemProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Outer Saxon Shield Silhouette */}
      <path
        d="M10 8H54V30C54 44.5 42.5 54.5 32 58C21.5 54.5 10 44.5 10 30V8Z"
        fill="#0A2E1D"
        stroke="#EAB308"
        strokeWidth="3"
      />
      {/* Inner Pixel Frame */}
      <path
        d="M15 13H49V29.5C49 41 40 49 32 52.2C24 49 15 41 15 29.5V13Z"
        fill="#0F5132"
        stroke="#1E7B4F"
        strokeWidth="1.5"
      />
      {/* Pixelated Langley Glass Atrium Roofline */}
      <rect x="22" y="18" width="20" height="4" fill="#FDE047" />
      <rect x="24" y="22" width="4" height="12" fill="#FEF08A" />
      <rect x="30" y="22" width="4" height="12" fill="#FEF08A" />
      <rect x="36" y="22" width="4" height="12" fill="#FEF08A" />
      {/* Pixel depth bands */}
      <rect x="18" y="36" width="28" height="3" fill="#5cd498" />
      <rect x="21" y="41" width="22" height="3" fill="#43cd88" />
      <rect x="26" y="46" width="12" height="3" fill="#EAB308" />
    </svg>
  );
}
