// 紙。縁の揺らぎと繊維のざらつきは SVG フィルターで描く。
export default function PaperSheet({ children, tilted = false, tape = false }: { children: React.ReactNode; tilted?: boolean; tape?: boolean }) {
  return (
    <div className={`sheet-wrap${tilted ? " tilted" : ""}`}>
      <svg className="sheet-defs" aria-hidden="true">
        <filter id="soft" x="-3%" y="-3%" width="106%" height="106%">
          <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="9" result="a" />
          <feDisplacementMap in="SourceGraphic" in2="a" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="2" />
          <feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.42  0 0 0 0 0.34  1.2 0 0 0 -0.5" />
        </filter>
      </svg>
      <div className="sheet-base" aria-hidden="true">
        <svg>
          <rect width="100%" height="100%" filter="url(#grain)" opacity="0.22" />
        </svg>
        <i />
      </div>
      {tape && <div className="tape" aria-hidden="true" />}
      {children}
    </div>
  );
}
