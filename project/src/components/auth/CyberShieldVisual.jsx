export default function CyberShieldVisual() {
  return (
    <div className="auth-centerpiece" aria-hidden="true">
      <div className="cyber-beam" />
      <div className="cyber-halo" />

      <svg
        className="cyber-shield-svg"
        viewBox="0 0 360 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="shieldEdge" x1="180" y1="32" x2="180" y2="288" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="50%" stopColor="#1E3A8A" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id="shieldFill" x1="180" y1="40" x2="180" y2="280" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#172554" stopOpacity="0.82" />
            <stop offset="60%" stopColor="#0F172A" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#020617" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="lockBody" x1="180" y1="145" x2="180" y2="225" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="45%" stopColor="#1E3A8A" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>
          <linearGradient id="orbitGrad" x1="25" y1="120" x2="335" y2="230" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0" />
            <stop offset="35%" stopColor="#60A5FA" stopOpacity="0.85" />
            <stop offset="70%" stopColor="#172554" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="pedestalGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.7" />
            <stop offset="55%" stopColor="#172554" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#020617" stopOpacity="0" />
          </radialGradient>
          <filter id="neonGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Pedestal floor glow */}
        <ellipse cx="180" cy="332" rx="148" ry="38" fill="url(#pedestalGlow)" />

        {/* Concentric holographic pedestal rings */}
        <ellipse cx="180" cy="332" rx="134" ry="27" stroke="#1E3A8A" strokeOpacity="0.55" strokeWidth="1.5" />
        <ellipse cx="180" cy="326" rx="108" ry="21" stroke="#3B82F6" strokeOpacity="0.55" strokeWidth="2" filter="url(#neonGlow)" />
        <ellipse cx="180" cy="320" rx="82" ry="15" stroke="#60A5FA" strokeOpacity="0.75" strokeWidth="2" />
        <ellipse cx="180" cy="314" rx="54" ry="9" fill="#172554" fillOpacity="0.55" stroke="#93C5FD" strokeWidth="1.5" />

        {/* Orbiting energy rings */}
        <g transform="rotate(-16 180 172)">
          <ellipse cx="180" cy="172" rx="145" ry="42" stroke="url(#orbitGrad)" strokeWidth="2" filter="url(#neonGlow)" />
          <circle cx="322" cy="172" r="3.5" fill="#93C5FD" filter="url(#neonGlow)" />
        </g>
        <g transform="rotate(18 180 172)">
          <ellipse cx="180" cy="172" rx="138" ry="38" stroke="url(#orbitGrad)" strokeWidth="1.5" strokeDasharray="10 6" />
          <circle cx="45" cy="172" r="3" fill="#60A5FA" filter="url(#neonGlow)" />
        </g>

        {/* Main Holographic Shield */}
        <path
          d="M180 38L276 74V156C276 218.5 234.8 269.6 180 288C125.2 269.6 84 218.5 84 156V74L180 38Z"
          fill="url(#shieldFill)"
          stroke="url(#shieldEdge)"
          strokeWidth="3.2"
          filter="url(#neonGlow)"
        />

        {/* Inner bevel shield */}
        <path
          d="M180 54L260 84V155C260 208.5 225.2 252.2 180 269C134.8 252.2 100 208.5 100 155V84L180 54Z"
          fill="#020617"
          fillOpacity="0.75"
          stroke="#1E3A8A"
          strokeOpacity="0.65"
          strokeWidth="1.4"
        />

        {/* Subtle vertical center seam */}
        <line x1="180" y1="56" x2="180" y2="266" stroke="#1E3A8A" strokeOpacity="0.35" strokeWidth="1" />

        {/* Glowing Padlock Shackle */}
        <path
          d="M153 145V125C153 110.1 165.1 98 180 98C194.9 98 207 110.1 207 125V145"
          stroke="#93C5FD"
          strokeWidth="10"
          strokeLinecap="round"
          filter="url(#neonGlow)"
        />
        <path
          d="M153 145V125C153 110.1 165.1 98 180 98C194.9 98 207 110.1 207 125V145"
          stroke="#172554"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Glowing Padlock Body */}
        <rect
          x="136"
          y="142"
          width="88"
          height="74"
          rx="14"
          fill="url(#lockBody)"
          stroke="#93C5FD"
          strokeWidth="2"
          filter="url(#neonGlow)"
        />
        <rect
          x="143"
          y="149"
          width="74"
          height="60"
          rx="9"
          fill="#020617"
          fillOpacity="0.5"
          stroke="#60A5FA"
          strokeOpacity="0.35"
          strokeWidth="1"
        />

        {/* Keyhole */}
        <circle cx="180" cy="173" r="8.5" fill="#020617" stroke="#93C5FD" strokeWidth="1.5" />
        <path d="M176.2 179L174 197H186L183.8 179H176.2Z" fill="#020617" stroke="#93C5FD" strokeWidth="1.3" />
      </svg>
    </div>
  );
}
