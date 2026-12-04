import type { ReactNode } from 'react';
import { SnowAnimation } from './SnowAnimation';
import { FinalCelebration, ChristmasEnding } from './Celebrations';
import '../../styles/scene.css';

function Pine({ x, y, scale = 1, pale = false }: { x: number; y: number; scale?: number; pale?: boolean }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={pale ? .49 : 1}>
    <path d="M-5 0 0-231 8 0" fill="#5e665d" />
    <path d="M0-247C-5-219-15-202-29-190L-12-191C-25-166-36-153-52-144L-28-146C-45-121-64-107-76-104L-48-103C-60-77-86-56-104-49L-74-50C-84-33-110-13-128-9Q-64 13 0 4Q65 12 125-11C103-18 83-36 73-52L101-48C76-66 60-82 49-106L78-100C55-118 39-135 29-152L52-146C31-166 20-184 14-200L30-193C13-215 5-229 0-247Z" fill={pale ? '#8dada6' : '#3c655e'} />
    <path d="M0-247C-7-218-12-204-29-190Q-13-198-2-197L10-211 14-200 30-193C10-218 4-231 0-247ZM-13-177C-25-159-40-148-52-144L-27-149-12-151 0-159 14-154 28-151 52-146C30-164 17-179 11-192L14-174-1-180ZM-31-135C-42-122-64-107-76-104L-53-108-35-113-22-108 0-116 25-110 48-113 78-100C59-115 46-129 37-142L39-125 21-128 4-133-6-126ZM-52-91C-64-72-86-56-104-49L-80-53-63-62-48-58-28-64-16-58 5-66 19-61 40-67 59-58 79-54 101-48C80-64 62-82 56-96L53-83 37-82 20-89 2-82-16-87-33-82ZM-79-38C-90-25-110-13-128-9Q-93-8-69-14L-58-9-37-14-18-8 4-15 27-8 43-14 64-8Q88-7 125-11C106-20 87-34 78-45L80-29 63-28 45-33 24-26 7-31-12-27-33-32-53-25Z" fill={pale ? '#e2ede1' : '#e5ebdb'} opacity=".95" />
    <path d="M-1-228 1-3M-1-154-25-145M1-117 46-102M1-71-59-49M1-28 70-9" fill="none" stroke="#bac7b5" strokeWidth="1.3" opacity=".65" />
  </g>;
}

function Cottage() {
  return <g transform="translate(195 653) rotate(-2)">
    <ellipse cx="42" cy="32" rx="133" ry="18" fill="#bac9bc" opacity=".48" />
    <path d="M-58-103 38-167 114-103 116 19-56 24Z" fill="#7d8070" stroke="#4d6158" strokeWidth="2" />
    <path d="m38-166 76 63 12-5-88-82-105 92 12 7Z" fill="#edecda" stroke="#a6b6a7" strokeWidth="2" />
    <path d="m-50-102 88-73 69 70" fill="none" stroke="#f9f2df" strokeWidth="10" strokeLinecap="round" />
    <path d="M-39-125-39-169-20-169-20-141" fill="#888c7a" stroke="#55665e" strokeWidth="2" />
    <path d="M-44-172Q-31-178-16-172L-16-165-44-165Z" fill="#f3efdc" />
    <path d="M-46-80H104M-51-57H108M-53-34H110M-53-10H112" stroke="#4e655d" strokeWidth="2" opacity=".6" />
    <path d="M12 21V-37Q33-54 53-37V20" fill="#4b5d52" stroke="#c2ba94" strokeWidth="3" />
    <circle cx="45" cy="-6" r="2" fill="#d9b86d" />
    <g className="cottage-window" fill="#f6d28d" stroke="#695c45" strokeWidth="3">
      <path d="M19-115Q33-132 47-115V-75H19Z" />
      <path d="M-35-58H-8V-23H-35Z" />
      <path d="M70-58H97V-23H70Z" />
    </g>
    <path d="M33-123V-77M20-99H46M-22-56V-23M-35-41H-8M83-57V-24M70-40H98" stroke="#8c7553" strokeWidth="2" />
    <path d="M-39-20Q-23-16-4-20M65-20Q82-16 101-20M12-72Q33-67 51-72" stroke="#f3edda" strokeWidth="6" strokeLinecap="round" />
    <path d="M-67 25Q7 15 51 24T122 17" fill="none" stroke="#f8f0db" strokeWidth="15" strokeLinecap="round" />
    <path d="M15-44Q34-59 52-43" fill="none" stroke="#244e40" strokeWidth="7" />
    {[19, 28, 40, 49].map((x, i) => <circle key={x} cx={x} cy={-47 - (i === 1 || i === 2 ? 4 : 0)} r="2.2" fill="#bb5546" />)}
    <path d="M-23-178Q-43-203-28-225Q-13-247-34-263" fill="none" stroke="#dbe3d5" strokeWidth="13" strokeLinecap="round" opacity=".12" />
  </g>;
}

function WinterLandscape() {
  return <svg className="winter-landscape" viewBox="0 0 1440 1000" fill="none" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
    <defs>
      <linearGradient id="snow-ground" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#b7cbc2" /><stop offset=".5" stopColor="#e1e6d9" /><stop offset="1" stopColor="#f0e9d7" /></linearGradient>
      <radialGradient id="window-glow"><stop stopColor="#ffd690" stopOpacity=".3" /><stop offset="1" stopColor="#ffd690" stopOpacity="0" /></radialGradient>
      <linearGradient id="mist-wash" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#b5c8bd" stopOpacity="0" /><stop offset="1" stopColor="#d7e1d4" stopOpacity=".65" /></linearGradient>
    </defs>
    <g opacity=".35">
      <Pine x={40} y={620} scale={1.42} pale /><Pine x={230} y={580} scale={.95} pale /><Pine x={350} y={590} scale={1.18} pale />
      <Pine x={540} y={610} scale={.65} pale /><Pine x={915} y={590} scale={.88} pale /><Pine x={1060} y={580} scale={1.16} pale /><Pine x={1260} y={620} scale={1.38} pale />
    </g>
    <path d="M0 583Q201 523 440 596T894 591T1440 560V1000H0Z" fill="url(#snow-ground)" />
    <path d="M0 708Q187 618 372 679T753 685T1101 661T1440 678V1000H0Z" fill="#dfe6d9" opacity=".72" />
    <path d="M154 1000Q373 802 224 667Q379 752 360 827Q352 904 583 1000Z" fill="#f5e8c9" opacity=".65" />
    <path d="M1440 863Q1293 731 1130 761T820 818Q640 861 469 820T0 872V1000H1440Z" fill="#f3eddd" opacity=".65" />
    <Pine x={65} y={706} scale={2.15} /><Pine x={1150} y={679} scale={1.55} /><Pine x={1360} y={752} scale={2.3} />
    <Pine x={348} y={663} scale={.68} pale /><Pine x={1010} y={667} scale={.66} pale />
    <ellipse cx="224" cy="628" rx="192" ry="155" fill="url(#window-glow)" />
    <Cottage />
    <g transform="translate(1242 748)" stroke="#52675d" strokeWidth="3">
      <path d="M0 0V-155M-13-156H13L10-187H-10ZM-17-188H17L0-202Z" fill="#53685d" />
      <path className="cottage-window" d="M-9-160H9L7-185H-7Z" fill="#ffdb92" strokeWidth="1" />
      <path d="M-20-185Q0-195 20-185M-8-151H8" stroke="#f5edda" strokeWidth="5" />
      <ellipse cx="0" cy="-168" rx="70" ry="80" stroke="none" fill="url(#window-glow)" />
    </g>
    <g stroke="#788c7e" strokeWidth="2.5" opacity=".6">
      <path d="M1028 799V732M1085 799V718M1148 788V699M1028 759 1148 726M1028 783 1148 752" />
      <path d="M1024 733 1032 731M1081 720 1089 717M1144 700 1152 697" stroke="#fff6e5" strokeWidth="6" strokeLinecap="round" />
    </g>
    <path d="M0 827Q74 815 141 837M1215 838Q1298 815 1440 853M206 915Q260 894 310 905M1070 947Q1120 931 1180 941" stroke="#b9c9ba" strokeWidth="2" opacity=".65" />
    <g fill="#3e5f50" opacity=".8"><path d="m102 908-9-29 16 21-3-30 13 34 10-20-4 28Z" /><path d="m1300 878-12-26 18 17-2-33 13 33 14-19-8 30Z" /></g>
    <g fill="#cbd7c8" opacity=".5">{Array.from({ length: 35 }, (_, i) => <ellipse key={i} cx={(i * 127 + 19) % 1440} cy={760 + (i * 37) % 235} rx={i % 3 + 2} ry="1" />)}</g>
    <rect y="400" width="1440" height="260" fill="url(#mist-wash)" opacity=".2" />
  </svg>;
}

function MobileLandscape() {
  return <svg className="mobile-landscape" viewBox="0 0 390 950" preserveAspectRatio="none" aria-hidden="true">
    <defs><radialGradient id="mobile-lamplight"><stop stopColor="#f5cf82" stopOpacity=".32"/><stop offset="1" stopColor="#f5cf82" stopOpacity="0"/></radialGradient></defs>
    <g opacity=".27"><Pine x={22} y={650} scale={.95} pale/><Pine x={350} y={610} scale={.9} pale/><Pine x={295} y={600} scale={.65} pale/><Pine x={90} y={620} scale={.55} pale/></g>
    <path d="M0 618Q78 588 171 634T390 612V950H0Z" fill="#b7c9ba"/>
    <path d="M0 690Q96 650 192 684T390 662V950H0Z" fill="#d3ddcb"/>
    <path d="M0 821Q137 769 252 799T390 795V950H0Z" fill="#e8e7d5"/>
    <path d="M-5 734Q87 641 49 593Q114 647 91 714T143 841Q84 800-5 795Z" fill="#eee2bc" opacity=".36"/>
    <g opacity=".8"><Pine x={-19} y={700} scale={1.1}/><Pine x={402} y={710} scale={1.25}/></g>
    <ellipse cx="36" cy="595" rx="80" ry="60" fill="url(#mobile-lamplight)"/>
    <g transform="translate(-39 379) scale(.37)"><Cottage/></g>
    <g stroke="#546e59" strokeWidth="1.5" opacity=".65"><path d="M338 737v-51m23 42v-47m25 38v-51m-48 35 48-20m-48 35 48-20"/><path d="m335 687 6-2m17-3 6-2m19-11 6-2" stroke="#f1edda" strokeWidth="3.5"/></g>
    <path d="M17 888q24-7 48-1m215 24q28-8 50-2m-142-58q22-6 43-1" stroke="#afc3ad" opacity=".5" fill="none"/>
  </svg>;
}

export function ChristmasScene({ children, celebrating = false, ending = false }: { children: ReactNode; celebrating?: boolean; ending?: boolean }) {
  return <main className={`christmas-scene${celebrating ? ' is-celebrating' : ''}${ending ? ' is-christmas-ending' : ''}`}>
    <div className="scene-sky" aria-hidden="true" />
    <WinterLandscape />
    <MobileLandscape />
    <div className="scene-stars" aria-hidden="true">{Array.from({ length: 15 }, (_, i) => <i key={i} style={{ left: `${(i * 47 + 7) % 100}%`, top: `${(i * 17 + 6) % 53}%`, animationDelay: `${i * .7}s` }} />)}</div>
    <svg className="scene-grain" aria-hidden="true" width="100%" height="100%"><filter id="scene-paper-grain"><feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="3" stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter><rect width="100%" height="100%" filter="url(#scene-paper-grain)" /></svg>
    <SnowAnimation intense={ending} />
    {children}
    {celebrating && <FinalCelebration />}
    {ending && <ChristmasEnding />}
  </main>;
}
