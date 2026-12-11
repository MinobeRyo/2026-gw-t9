// 古い紙。縁の揺らぎ・繊維・シミ・折り目はすべて SVG フィルターで描く。
export default function PaperSheet({ children, tilted = false, tape = false }: { children: React.ReactNode; tilted?: boolean; tape?: boolean }) {
  return (
    <div className={`sheet-wrap${tilted ? " tilted" : ""}`}>
      <svg className="sheet-defs" aria-hidden="true">
        <filter id="deckle" x="-4%" y="-4%" width="108%" height="108%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="7" result="a" />
          <feDisplacementMap in="SourceGraphic" in2="a" scale="16" xChannelSelector="R" yChannelSelector="G" result="b" />
          <feTurbulence type="fractalNoise" baseFrequency="0.45" numOctaves="2" seed="3" result="c" />
          <feDisplacementMap in="b" in2="c" scale="5" xChannelSelector="G" yChannelSelector="R" />
        </filter>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="2" />
          <feColorMatrix values="0 0 0 0 0.36  0 0 0 0 0.26  0 0 0 0 0.14  1.5 0 0 0 -0.5" />
        </filter>
        <filter id="stain">
          <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="3" seed="11" />
          <feColorMatrix values="0 0 0 0 0.55  0 0 0 0 0.36  0 0 0 0 0.16  3 0 0 0 -1.35" />
        </filter>
      </svg>
      <div className="sheet-base" aria-hidden="true">
        <svg>
          <rect width="100%" height="100%" filter="url(#stain)" opacity="0.38" />
          <rect width="100%" height="100%" filter="url(#grain)" opacity="0.45" />
        </svg>
        <i />
        <i />
      </div>
      {tape && <div className="tape" aria-hidden="true" />}
      {children}
    </div>
  );
}
