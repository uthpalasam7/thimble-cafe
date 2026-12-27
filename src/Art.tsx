// Every item is drawn the way you see it on the table: from straight above.
import type { ReactNode } from 'react'

const Shadow = ({ r = 78 }: { r?: number }) => <circle cx="104" cy="109" r={r} fill="#241a2e" opacity=".13" />

function Cup({ drink, art, small, tint = '#fff', edge = '#e9e4ec' }: { drink: string; art?: ReactNode; small?: boolean; tint?: string; edge?: string }) {
  const s = small ? 0.74 : 1
  return (
    <>
      <Shadow r={small ? 66 : 80} />
      <circle cx="100" cy="100" r={small ? 66 : 80} fill={tint} />
      <circle cx="100" cy="100" r={small ? 58 : 71} fill="none" stroke={edge} strokeWidth="2.5" />
      <g transform={`translate(100 100) rotate(-32) scale(${s})`}>
        <circle cx="4" cy="6" r="56" fill="#241a2e" opacity=".12" />
        <rect x="46" y="-10" width="36" height="20" rx="10" fill={tint} stroke={edge} strokeWidth="2.5" />
        <circle r="55" fill={tint} stroke={edge} strokeWidth="2.5" />
        <circle r="45" fill={drink} />
        <path d="M-37 -14A40 40 0 0 1 -6 -39" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="4" strokeLinecap="round" />
        <g transform="rotate(32)">{art}</g>
      </g>
    </>
  )
}

function Glass({ drink, ice, children }: { drink: string; ice: string; children?: ReactNode }) {
  return (
    <>
      <circle cx="106" cy="112" r="68" fill="#241a2e" opacity=".13" />
      <circle cx="100" cy="100" r="68" fill="#fff" opacity=".75" />
      <circle cx="100" cy="100" r="59" fill={drink} />
      {[[78, 80, 14], [117, 76, -20], [92, 124, 38], [128, 115, 8]].map(([x, y, a], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}>
          <rect x="-16" y="-16" width="32" height="32" rx="7" fill={ice} opacity=".8" />
          <path d="M-9 -8h12" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".9" />
        </g>
      ))}
      {children}
      <circle cx="100" cy="100" r="63.5" fill="none" stroke="#fff" strokeWidth="7" opacity=".9" />
    </>
  )
}

const Plate = ({ children, tint = '#fff', edge = '#e9e4ec' }: { children: ReactNode; tint?: string; edge?: string }) => (
  <><Shadow r={82} /><circle cx="100" cy="100" r="82" fill={tint} /><circle cx="100" cy="100" r="62" fill="none" stroke={edge} strokeWidth="2.5" />{children}</>
)

const leaf = (
  <g fill="#fbeedd">
    <path d="M0 32C-24 12-28-8-15-17C-7-22 0-15 0-9C0-15 7-22 15-17C28-8 24 12 0 32Z" />
    <path d="M0 18C-12 7-14-3-8-7C-4-10 0-6 0-3C0-6 4-10 8-7C14-3 12 7 0 18Z" fill="#b87443" />
  </g>
)

const ART: Record<string, ReactNode> = {
  espresso: <Cup small drink="#4a2416" art={<circle r="37" fill="none" stroke="#b06d36" strokeWidth="9" opacity=".85" />} />,
  cappuccino: <Cup drink="#b87443" tint="#d93a25" edge="#b52c19" art={leaf} />,
  'iced-latte': <Glass drink="#c69468" ice="#f3dfc8"><path d="M54 104C70 90 84 116 100 101S132 92 146 104" fill="none" stroke="#f7e8d6" strokeWidth="9" strokeLinecap="round" opacity=".55" /></Glass>,
  'green-tea': <Cup drink="#b9c95a" tint="#2d5a4a" edge="#1f4336" art={<g transform="rotate(-24)"><path d="M-16 0C-8-13 10-13 18 0C10 11-8 11-16 0Z" fill="#5f8a34" /><path d="M-14 0H14" stroke="#3f6320" strokeWidth="2.5" /></g>} />,
  'chai-latte': <Cup drink="#d6a066" art={<><circle r="25" fill="#f4e0c4" /><g stroke="#7a3f1d" strokeWidth="5" strokeLinecap="round">{[0, 45, 90, 135, 180, 225, 270, 315].map(a => <path key={a} d="M0-5V-15" transform={`rotate(${a})`} />)}</g><circle r="4" fill="#7a3f1d" /></>} />,
  'lemon-iced-tea': <Glass drink="#dd8a2e" ice="#f7cf94"><g transform="translate(88 104) rotate(12)"><circle r="31" fill="#ffd22e" /><circle r="26" fill="#fff6cf" />{[0, 60, 120, 180, 240, 300].map(a => <path key={a} d="M0-4L9-21Q0-26-9-21Z" fill="#ffdf57" transform={`rotate(${a})`} />)}</g></Glass>,
  croissant: (
    <Plate tint="#3d6fb6" edge="#5c8bcd">
      <g strokeLinejoin="round">
        <path d="M43 128C38 92 66 58 102 58S164 90 159 128C158 138 144 140 141 130C136 112 122 101 101 101S66 112 61 130C58 140 44 138 43 128Z" transform="translate(4 7)" fill="#241a2e" opacity=".2" />
        <path d="M43 128C38 92 66 58 102 58S164 90 159 128C158 138 144 140 141 130C136 112 122 101 101 101S66 112 61 130C58 140 44 138 43 128Z" fill="#dc8f3c" />
        <path d="M47 102C54 82 66 69 80 63L87 103C75 107 66 116 61 128Z" fill="#eeb05e" opacity=".55" /><path d="M155 102C148 82 136 69 122 63L115 103C127 107 136 116 141 128Z" fill="#eeb05e" opacity=".55" />
        <g fill="none" stroke="#a65c1c" strokeWidth="4" strokeLinecap="round"><path d="M80 63C88 76 89 90 87 102" /><path d="M122 63C114 76 113 90 115 102" /><path d="M57 82C67 90 71 101 70 113" /><path d="M145 82C135 90 131 101 132 113" /></g>
        <path d="M94 67Q102 64 110 67" fill="none" stroke="#fbd79a" strokeWidth="5" strokeLinecap="round" />
      </g>
    </Plate>
  ),
  'avocado-toast': (
    <Plate>
      <g transform="rotate(-14 100 100)">
        <path d="M56 82C44 66 60 50 78 53H122C140 50 156 66 144 82V136C144 144 139 149 131 149H69C61 149 56 144 56 136Z" transform="translate(4 6)" fill="#241a2e" opacity=".14" />
        <path d="M56 82C44 66 60 50 78 53H122C140 50 156 66 144 82V136C144 144 139 149 131 149H69C61 149 56 144 56 136Z" fill="#b8722f" />
        <path d="M64 81C55 68 66 58 80 61H120C134 58 145 68 136 81V133C136 138 133 141 128 141H72C67 141 64 138 64 133Z" fill="#f0d09a" />
        <path d="M71 83C66 72 76 66 88 69C101 64 115 66 125 69C134 74 129 86 130 98C132 112 130 128 122 133C108 137 92 133 79 134C68 131 71 116 70 104C68 96 73 90 71 83Z" fill="#8fbb45" />
        <g fill="none" stroke="#b7d873" strokeWidth="6" strokeLinecap="round"><path d="M80 82Q100 74 120 83" /><path d="M80 101Q100 93 121 102" /><path d="M80 120Q100 112 120 121" /></g>
        <g fill="#d93a25"><circle cx="90" cy="91" r="3.5" /><circle cx="111" cy="111" r="3.5" /><circle cx="117" cy="91" r="2.5" /><circle cx="87" cy="111" r="2.5" /><circle cx="101" cy="127" r="3" /><circle cx="101" cy="73" r="2.5" /></g>
      </g>
    </Plate>
  ),
  'chocolate-cake': (
    <Plate tint="#ffcf4a" edge="#eab52a">
      <g transform="rotate(24 100 100)">
        <path d="M100 44L138 136Q100 158 62 136Z" transform="translate(4 6)" fill="#241a2e" opacity=".18" strokeLinejoin="round" />
        <path d="M100 46L137 135Q100 156 63 135Z" fill="#4a2217" stroke="#4a2217" strokeWidth="7" strokeLinejoin="round" />
        <path d="M100 60L126 126Q100 140 74 126Z" fill="#6a3322" stroke="#6a3322" strokeWidth="4" strokeLinejoin="round" />
        <g fill="#fbeedd">{[-26, -9, 9, 26].map(x => <circle key={x} cx={100 + x} cy={137 - Math.abs(x) * .16} r="8" />)}</g>
        <circle cx="100" cy="106" r="12" fill="#d93a25" /><circle cx="96" cy="102" r="3.5" fill="#fff" opacity=".7" />
      </g>
    </Plate>
  ),
}

export const Art = ({ id }: { id: string }) => <svg viewBox="0 0 200 200" aria-hidden="true">{ART[id]}</svg>
