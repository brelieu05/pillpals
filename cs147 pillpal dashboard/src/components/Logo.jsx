import React from 'react'

function Logo({ size = 40 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 300 300"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Background (optional, light) */}

      {/* Shadow */}
      <ellipse cx="150" cy="245" rx="70" ry="18" fill="#d3e2f2" opacity="0.7"/>

      {/* Tail */}
      <path
        d="M70 210
           C 40 200, 35 170, 55 150
           C 75 130, 90 135, 95 145
           C 83 160, 80 180, 90 205
           Z"
        fill="#7d5a3a"
        stroke="#4f3521"
        strokeWidth="2"
      />

      {/* Body */}
      <ellipse
        cx="150"
        cy="180"
        rx="70"
        ry="55"
        fill="#a77a4c"
        stroke="#4f3521"
        strokeWidth="2"
      />

      {/* Belly highlight */}
      <ellipse
        cx="150"
        cy="190"
        rx="45"
        ry="35"
        fill="#d1ac7c"
        opacity="0.9"
      />

      {/* Back stripe */}
      <path
        d="M100 145
           C 135 125, 175 125, 200 145
           C 175 135, 135 135, 100 145
           Z"
        fill="#5b3d27"
        opacity="0.9"
      />

      {/* Head base */}
      <ellipse
        cx="190"
        cy="135"
        rx="38"
        ry="28"
        fill="#a77a4c"
        stroke="#4f3521"
        strokeWidth="2"
      />

      {/* Snout */}
      <path
        d="M210 135
           C 235 135, 260 142, 275 150
           C 260 148, 235 148, 213 146
           Z"
        fill="#8c643f"
        stroke="#4f3521"
        strokeWidth="2"
      />

      {/* Nose tip */}
      <circle cx="276" cy="150" r="4" fill="#2e1d12"/>

      {/* Eye */}
      <circle cx="200" cy="130" r="4.5" fill="#2e1d12"/>
      <circle cx="199" cy="129" r="1.5" fill="#ffffff"/>

      {/* Ear */}
      <path
        d="M178 112
           C 174 102, 176 92, 186 90
           C 187 98, 185 107, 178 112
           Z"
        fill="#a77a4c"
        stroke="#4f3521"
        strokeWidth="2"
      />

      {/* Smile */}
      <path
        d="M205 145
           Q 210 150, 218 148"
        fill="none"
        stroke="#2e1d12"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Front leg (back one) */}
      <path
        d="M140 205
           C 135 225, 135 240, 142 245
           C 150 244, 152 230, 152 215
           Z"
        fill="#8c643f"
        stroke="#4f3521"
        strokeWidth="2"
      />

      {/* Back leg */}
      <path
        d="M185 205
           C 180 225, 181 240, 188 245
           C 195 244, 198 230, 198 215
           Z"
        fill="#8c643f"
        stroke="#4f3521"
        strokeWidth="2"
      />

      {/* Arm holding pill */}
      <path
        d="M155 170
           C 175 165, 195 165, 210 170
           C 205 178, 190 185, 175 186
           Z"
        fill="#8c643f"
        stroke="#4f3521"
        strokeWidth="2"
      />

      {/* Hand/paw */}
      <ellipse
        cx="212"
        cy="176"
        rx="10"
        ry="8"
        fill="#8c643f"
        stroke="#4f3521"
        strokeWidth="2"
      />

      {/* Pill (capsule) */}
      <g transform="translate(210 176) rotate(-20)">
        <defs>
          <clipPath id="pillClip">
            <rect x="-17" y="-7" width="17" height="14" rx="7" ry="7"/>
          </clipPath>
        </defs>
        {/* outline */}
        <rect
          x="-17"
          y="-7"
          width="34"
          height="14"
          rx="7"
          ry="7"
          fill="#ffffff"
          stroke="#1a1a1a"
          strokeWidth="1.5"
        />
        {/* left half */}
        <rect
          x="-17"
          y="-7"
          width="17"
          height="14"
          fill="#ff6b6b"
          clipPath="url(#pillClip)"
        />
        {/* center line */}
        <line
          x1="0"
          y1="-6"
          x2="0"
          y2="6"
          stroke="#1a1a1a"
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.7"
        />
      </g>

      {/* Little sparkles near pill */}
      <g opacity="0.8">
        <path
          d="M230 145 L232 150 L237 152 L232 154 L230 159 L228 154 L223 152 L228 150 Z"
          fill="#ffd93b"
        />
        <circle cx="242" cy="164" r="3" fill="#ffd93b"/>
      </g>

      {/* Tiny blush on cheeks */}
      <ellipse cx="208" cy="138" rx="6" ry="3.5" fill="#f8a5a5" opacity="0.8"/>
    </svg>
  )
}

export default Logo
