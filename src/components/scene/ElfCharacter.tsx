import { useId } from 'react';

export type ElfExpression = 'neutral' | 'happy' | 'sad' | 'mischievous' | 'surprised' | 'proud' | 'waving';

export function ElfCharacter({ expression = 'neutral', onClick }: { expression?: ElfExpression; onClick?: () => void }) {
  const id = useId().replace(/:/g, '');
  const joyful = ['happy', 'proud', 'waving'].includes(expression);
  const sad = expression === 'sad';
  const surprise = expression === 'surprised';
  const mischievous = expression === 'mischievous';
  return <button type="button" className={`elf-character elf-${expression}`} onClick={onClick} aria-label="Rileggi il messaggio dell'elfo" data-expression={expression}>
    <svg viewBox="0 0 220 290" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-skin`} cx=".42" cy=".34" r=".7"><stop stopColor="#f6d4aa" /><stop offset=".7" stopColor="#e9b386" /><stop offset="1" stopColor="#ca8b65" /></radialGradient>
        <linearGradient id={`${id}-coat`} x1="0" y1="0" x2="1" y2=".7"><stop stopColor="#789469" /><stop offset=".45" stopColor="#456e4c" /><stop offset="1" stopColor="#274f3e" /></linearGradient>
        <linearGradient id={`${id}-hat`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#c36750" /><stop offset=".55" stopColor="#a7463b" /><stop offset="1" stopColor="#783d35" /></linearGradient>
        <radialGradient id={`${id}-blush`}><stop stopColor="#cd6c56" stopOpacity=".6" /><stop offset="1" stopColor="#cd6c56" stopOpacity="0" /></radialGradient>
        <pattern id={`${id}-cloth`} width="8" height="8" patternUnits="userSpaceOnUse"><path d="M1 0v3m4 1v4M0 6h2m3-4h3" stroke="#efe1b3" strokeWidth=".55" opacity=".14" /></pattern>
      </defs>
      <ellipse cx="113" cy="274" rx="86" ry="10" fill="#677e67" opacity=".17" />
      <g className="elf-body">
        <path d="M82 207 67 253 93 259 113 225M127 215l12 43 25-6-11-47" fill="#bd6950" stroke="#814c36" strokeWidth="1.6" />
        <path d="m73 235 25 9m-29 3 26 9m42-20 22-6m-20 18 24-6" stroke="#f0cf9e" strokeWidth="6" />
        <path d="M67 249Q52 265 34 257Q33 278 63 276L94 271Q98 258 87 254Z" fill="#8e453b" stroke="#653b32" strokeWidth="1.8" />
        <path d="M141 251Q158 260 181 251Q194 269 169 275L143 270Q132 263 141 251Z" fill="#8e453b" stroke="#653b32" strokeWidth="1.8" />
        <path d="M39 267Q57 273 91 266M142 265Q161 273 179 262" stroke="#bf7654" strokeWidth="1.3" />
        <path d="M75 142Q109 128 148 143L165 210Q146 224 117 216L104 224Q81 221 62 210Z" fill={`url(#${id}-coat)`} stroke="#36553e" strokeWidth="1.8" />
        <path d="M75 143Q108 128 149 143L164 210Q142 221 117 216L104 223 62 211Z" fill={`url(#${id}-cloth)`} />
        <path d="M109 155 115 214M78 181l-8 22m65-32 8 31" stroke="#274f3e" strokeWidth="1.5" opacity=".7" />
        <path d="M65 198Q111 208 159 197L162 210Q116 223 62 210Z" fill="#564536" stroke="#3f4030" />
        <path d="M103 201 125 202 124 218 102 217Z" fill="#c3a05e" stroke="#705c35" strokeWidth="1.3" /><path d="m108 206 12 1-1 6-11-1Z" fill="#5b4934" /><path d="M114 207v7" stroke="#e3c37d" strokeWidth="2" />
        <path d="m83 136 26 15 31-15 14 12-19 22-13-12-14 17-14-18-15 6-14-16Z" fill="#a6493c" stroke="#803d33" strokeWidth="1" />
        <path d="m84 139 25 13 30-13M108 156v13" stroke="#cc7c59" strokeWidth="1.1" opacity=".8" />
        <g className="elf-left-arm">
          <path d="M76 148Q59 143 46 174L43 193Q58 202 72 191L81 170" fill={`url(#${id}-coat)`} stroke="#36553e" strokeWidth="1.6" />
          <path d="m43 184-1 13q13 7 26-1l1-13q-14 6-26 1Z" fill="#e7d9b3" stroke="#b9aa86" strokeWidth="1" />
          <path d="M44 197Q43 212 53 217L68 214Q78 210 74 205L66 206 72 201Q74 196 68 195L60 200 61 194Q55 191 44 197Z" fill={`url(#${id}-skin)`} stroke="#ab7956" strokeWidth="1.2" />
          <path d="m53 207 12 1m-12 3 11 1" stroke="#b88460" strokeWidth="1" strokeLinecap="round" />
        </g>
        <g className="elf-right-arm">
          <path d="M145 145Q165 140 177 157L191 177Q184 191 170 189L149 173" fill={`url(#${id}-coat)`} stroke="#36553e" strokeWidth="1.6" />
          <path d="m177 163 15 11q-1 13-16 18l-10-13q10-3 11-16Z" fill="#e7d9b3" stroke="#b9aa86" strokeWidth="1" />
          <path d="M186 177Q197 168 203 175Q204 180 197 185Q209 182 208 188Q209 192 200 196Q204 201 198 205Q188 208 179 195L175 189Q186 186 186 177Z" fill={`url(#${id}-skin)`} stroke="#ab7956" strokeWidth="1.2" />
          <path d="m193 190 8-3m-10 8 9-3" stroke="#b88460" strokeWidth="1" strokeLinecap="round" />
        </g>
        <circle cx="111" cy="183" r="2.7" fill="#d3b772" stroke="#887642" />
      </g>
      <g className="elf-head">
        <path d="M76 85Q63 83 39 67Q45 98 73 111M145 85Q159 84 181 67Q175 100 145 111" fill={`url(#${id}-skin)`} stroke="#ad7758" strokeWidth="1.6" />
        <path d="M69 91 49 78q8 18 23 19m79-6 20-13q-8 18-23 19" fill="#d09272" stroke="#b87a58" strokeWidth="1" />
        <path d="M72 87Q67 109 82 128Q96 147 115 145Q140 142 150 121Q159 102 150 80Q142 56 108 57Q80 58 72 87Z" fill={`url(#${id}-skin)`} stroke="#a77550" strokeWidth="1.5" />
        <path d="M72 87Q73 68 92 63Q106 53 130 65L151 80 148 93Q141 86 137 75Q124 93 116 88L122 76Q108 91 96 88L103 76Q89 91 78 88L75 102Z" fill="#b18a51" stroke="#896b41" strokeWidth="1.2" />
        <path d="M81 82q12-3 20-13M99 82q15-4 22-16m-3 17q10-9 12-14m9 5 8 12" stroke="#e2bd7a" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="85" cy="116" rx="12" ry="8" fill={`url(#${id}-blush)`} /><ellipse cx="139" cy="116" rx="12" ry="8" fill={`url(#${id}-blush)`} />
        <g className="elf-eyebrows" stroke="#805e38" strokeWidth="2.3" strokeLinecap="round">
          <path d={sad ? 'M84 96Q89 96 96 91' : mischievous ? 'M83 93Q90 89 98 94' : surprise ? 'M83 91Q89 86 97 90' : 'M83 96Q90 91 97 94'} />
          <path d={sad ? 'M125 92Q132 96 139 95' : mischievous ? 'M126 91Q134 85 141 90' : surprise ? 'M126 89Q134 86 140 91' : 'M126 94Q133 91 140 96'} />
        </g>
        <g className="elf-eyes">
          {expression === 'proud' ? <g stroke="#4d5739" strokeWidth="2" strokeLinecap="round"><path d="M84 105q7-8 14 0M125 105q8-8 15 0" /></g> : <>
            <path d={joyful ? 'M83 104Q91 94 99 104Q91 113 83 104Z' : 'M83 103Q91 93 99 103Q92 115 83 103Z'} fill="#fff2d1" stroke="#6f7650" strokeWidth=".9" />
            <path d={joyful ? 'M124 104Q132 94 141 103Q133 113 124 104Z' : 'M124 103Q132 93 141 102Q134 115 124 103Z'} fill="#fff2d1" stroke="#6f7650" strokeWidth=".9" />
            <ellipse cx={mischievous ? 94 : 92} cy="103" rx="4.4" ry={surprise ? 6.1 : 5.1} fill="#597242" /><ellipse cx={mischievous ? 135 : 132} cy="103" rx="4.4" ry={surprise ? 6.1 : 5.1} fill="#597242" />
            <ellipse cx={mischievous ? 94 : 92} cy="103" rx="2.1" ry="3.7" fill="#28382e" /><ellipse cx={mischievous ? 135 : 132} cy="103" rx="2.1" ry="3.7" fill="#28382e" />
            <circle cx="90.5" cy="101" r="1.25" fill="#fff8e4" /><circle cx="130.5" cy="101" r="1.25" fill="#fff8e4" />
          </>}
        </g>
        <path d="M109 103Q105 112 109 115Q113 117 117 113" stroke="#b78057" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M108 115q5 3 9 0" stroke="#ecbf91" strokeWidth="1.2" />
        <g className="elf-mouth">
          {surprise ? <ellipse cx="112" cy="127" rx="4.8" ry="7" fill="#8d4a39" stroke="#a26749" strokeWidth="1.2" /> : sad ? <path d="M102 129Q111 121 122 128" stroke="#92533e" strokeWidth="1.9" strokeLinecap="round" /> : joyful ? <><path d="M97 121Q112 128 128 120Q118 141 104 132Z" fill="#8f4938" stroke="#9b5d42" strokeWidth="1" /><path d="M100 123q13 5 24-.5l-3 4q-10 2-19-1Z" fill="#fff0cb" /><path d="M108 133q6-4 12-2" stroke="#d58b6e" strokeWidth="2.3" strokeLinecap="round" /></> : <path d={mischievous ? 'M100 125Q115 134 130 117M128 116l4 2' : 'M99 124Q112 136 126 122'} stroke="#98543e" strokeWidth="1.8" strokeLinecap="round" />}
        </g>
        <path d="M77 70Q74 36 108 16Q147-4 169 25Q189 44 198 64L181 68Q167 47 156 42Q158 58 148 76Z" fill={`url(#${id}-hat)`} stroke="#7d4233" strokeWidth="1.7" />
        <path d="M78 70Q77 36 108 16Q147-4 169 25Q189 44 198 64L181 68Q167 47 156 42Q158 58 148 76Z" fill={`url(#${id}-cloth)`} />
        <path d="M88 55Q93 30 116 16M126 12Q150 21 153 43M160 29l20 20M136 40l9 21" stroke="#d38262" strokeWidth="1.7" strokeLinecap="round" opacity=".6" />
        <path d="M72 66Q110 54 151 68L153 81Q111 68 71 80Z" fill="#eee0bc" stroke="#b5a47f" strokeWidth="1.4" />
        <path d="M75 69q5-5 9-1 5-6 10-2 6-6 10-2 7-4 12-1 6-3 11 1 7-1 11 3 6-1 10 4" stroke="#fff4d6" strokeWidth="4" strokeLinecap="round" />
        <circle cx="190" cy="68" r="12" fill="#edddba" stroke="#b6a47d" strokeWidth="1.2" /><path d="m185 59 4 3 5-3-1 5 6 3-5 3 2 5-6-3-5 4 1-6-6-2 6-3Z" fill="#f7eacf" opacity=".8" />
        <g fill="#a87950" opacity=".6"><circle cx="81" cy="115" r=".7" /><circle cx="86" cy="112" r=".6" /><circle cx="91" cy="117" r=".7" /><circle cx="134" cy="116" r=".7" /><circle cx="140" cy="113" r=".6" /><circle cx="144" cy="117" r=".7" /></g>
      </g>
    </svg>
  </button>;
}
