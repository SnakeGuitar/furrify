import { mkdir, writeFile } from 'node:fs/promises'

const out = 'public/portfolio'
await mkdir(out, { recursive: true })

const defs = (id, p) => `
<defs>
  <radialGradient id="bg-${id}" cx="50%" cy="35%" r="80%">
    <stop offset="0" stop-color="${p.glow}"/>
    <stop offset="0.55" stop-color="${p.bg}"/>
    <stop offset="1" stop-color="${p.ink}"/>
  </radialGradient>
  <linearGradient id="fur-${id}" x1="0" y1="0" x2="0.8" y2="1">
    <stop offset="0" stop-color="${p.fur}"/>
    <stop offset="0.6" stop-color="${p.fur2}"/>
    <stop offset="1" stop-color="${p.ink}"/>
  </linearGradient>
  <linearGradient id="cream-${id}" x1="0" y1="0" x2="0.5" y2="1">
    <stop offset="0" stop-color="${p.cream}"/>
    <stop offset="1" stop-color="${p.cream2}"/>
  </linearGradient>
  <linearGradient id="accent-${id}" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${p.accent}"/>
    <stop offset="1" stop-color="${p.accent2}"/>
  </linearGradient>
  <pattern id="dots-${id}" width="26" height="26" patternUnits="userSpaceOnUse">
    <circle cx="3" cy="3" r="1.6" fill="${p.accent}" opacity=".18"/>
  </pattern>
  <filter id="soft-${id}" x="-40%" y="-40%" width="180%" height="180%">
    <feGaussianBlur stdDeviation="38"/>
  </filter>
  <filter id="grain-${id}">
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
    <feComponentTransfer><feFuncA type="linear" slope=".08"/></feComponentTransfer>
  </filter>
</defs>`

function eyes(p, y = 590) {
  return `
  <g>
    <ellipse cx="350" cy="${y}" rx="76" ry="58" fill="${p.eyeBg}"/>
    <ellipse cx="550" cy="${y}" rx="76" ry="58" fill="${p.eyeBg}"/>
    <ellipse cx="358" cy="${y + 4}" rx="44" ry="48" fill="url(#accent-${p.id})"/>
    <ellipse cx="542" cy="${y + 4}" rx="44" ry="48" fill="url(#accent-${p.id})"/>
    <ellipse cx="358" cy="${y + 6}" rx="21" ry="35" fill="${p.ink}"/>
    <ellipse cx="542" cy="${y + 6}" rx="21" ry="35" fill="${p.ink}"/>
    <circle cx="343" cy="${y - 16}" r="12" fill="${p.cream}"/>
    <circle cx="527" cy="${y - 16}" r="12" fill="${p.cream}"/>
    <circle cx="374" cy="${y + 20}" r="6" fill="${p.cream}" opacity=".7"/>
    <circle cx="558" cy="${y + 20}" r="6" fill="${p.cream}" opacity=".7"/>
    <path d="M276 ${y - 72} Q 350 ${y - 96} 424 ${y - 68}" stroke="${p.ink}" stroke-width="13" fill="none" stroke-linecap="round" opacity=".7"/>
    <path d="M476 ${y - 68} Q 550 ${y - 96} 624 ${y - 72}" stroke="${p.ink}" stroke-width="13" fill="none" stroke-linecap="round" opacity=".7"/>
  </g>`
}

function snout(p, y = 700) {
  return `
  <g>
    <path d="M390 ${y - 30} Q 450 ${y + 8} 450 ${y + 26} Q 450 ${y + 8} 510 ${y - 30} Q 500 ${y + 80} 450 ${y + 96} Q 400 ${y + 80} 390 ${y - 30}Z" fill="url(#cream-${p.id})"/>
    <path d="M426 ${y + 6} Q 450 ${y + 22} 474 ${y + 6} Q 472 ${y + 38} 450 ${y + 42} Q 428 ${y + 38} 426 ${y + 6}Z" fill="${p.ink}"/>
    <path d="M450 ${y + 40} V ${y + 62} M450 ${y + 62} Q 428 ${y + 76} 412 ${y + 62} M450 ${y + 62} Q 472 ${y + 76} 488 ${y + 62}" stroke="${p.ink}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M422 ${y + 86} Q 450 ${y + 108} 478 ${y + 86} Q 450 ${y + 74} 422 ${y + 86}Z" fill="${p.tongue}"/>
  </g>`
}

function whiskers(p) {
  return `<g stroke="${p.cream}" stroke-width="5" stroke-linecap="round" opacity=".65">
    <path d="M330 690 L 210 670 M 332 712 L 206 720 M 570 690 L 690 670 M 568 712 L 694 720"/>
  </g>`
}

const variants = {
  wolf: (p) => `
    <path d="M300 520 Q 240 330 262 236 Q 350 290 380 420Z" fill="url(#fur-${p.id})"/>
    <path d="M600 520 Q 660 330 638 236 Q 550 290 520 420Z" fill="url(#fur-${p.id})"/>
    <path d="M318 448 Q 278 330 288 292 Q 338 330 354 410Z" fill="${p.inner}"/>
    <path d="M582 448 Q 622 330 612 292 Q 562 330 546 410Z" fill="${p.inner}"/>
    <path d="M250 440 Q 290 380 450 370 Q 610 380 650 440 Q 690 640 620 780 Q 540 900 450 900 Q 360 900 280 780 Q 210 640 250 440Z" fill="url(#fur-${p.id})"/>
    <path d="M300 700 Q 360 810 450 850 Q 540 810 600 700 Q 590 870 450 920 Q 310 870 300 700Z" fill="url(#cream-${p.id})"/>
    <path d="M330 430 Q 400 470 450 452 Q 500 470 570 430 Q 540 390 450 382 Q 360 390 330 430Z" fill="${p.mark}"/>
    <path d="M352 510 Q 384 492 416 510 M484 510 Q 516 492 548 510" stroke="${p.mark}" stroke-width="12" fill="none" stroke-linecap="round"/>
    ${eyes(p)}
    ${snout(p)}
    ${whiskers(p)}
    <path d="M240 820 Q 180 960 200 1120 L 700 1120 Q 720 960 660 820 Q 560 890 450 890 Q 340 890 240 820Z" fill="url(#fur-${p.id})"/>
    <path d="M380 900 Q 450 970 520 900 Q 540 1030 450 1120 Q 360 1030 380 900Z" fill="url(#cream-${p.id})"/>
  `,
  feline: (p) => `
    <path d="M280 440 Q 240 300 270 220 Q 350 270 380 400Z" fill="url(#fur-${p.id})"/>
    <path d="M620 440 Q 660 300 630 220 Q 550 270 520 400Z" fill="url(#fur-${p.id})"/>
    <path d="M300 400 Q 280 310 290 270 Q 340 310 350 380Z" fill="${p.inner}"/>
    <path d="M600 400 Q 620 310 610 270 Q 560 310 550 380Z" fill="${p.inner}"/>
    <path d="M240 500 Q 300 410 450 400 Q 600 410 660 500 Q 690 690 590 810 Q 520 880 450 880 Q 380 880 310 810 Q 210 690 240 500Z" fill="url(#fur-${p.id})"/>
    <path d="M280 730 Q 350 820 450 830 Q 550 820 620 730 Q 600 900 450 920 Q 300 900 280 730Z" fill="url(#cream-${p.id})"/>
    <path d="M300 440 Q 450 490 600 440" stroke="${p.mark}" stroke-width="20" fill="none" stroke-linecap="round"/>
    <path d="M330 470 Q 370 450 410 470 M490 470 Q 530 450 570 470" stroke="${p.ink}" stroke-width="10" fill="none"/>
    ${eyes(p, 600)}
    ${snout(p, 710)}
    ${whiskers(p)}
    <path d="M220 840 Q 160 980 190 1120 L 710 1120 Q 740 980 680 840 Q 570 900 450 900 Q 330 900 220 840Z" fill="url(#fur-${p.id})"/>
  `,
  dragon: (p) => `
    <path d="M300 440 Q 240 340 220 250 Q 300 270 340 330 Q 360 380 360 430Z" fill="url(#accent-${p.id})"/>
    <path d="M600 440 Q 660 340 680 250 Q 600 270 560 330 Q 540 380 540 430Z" fill="url(#accent-${p.id})"/>
    <path d="M290 480 Q 330 400 450 395 Q 570 400 610 480 Q 650 650 580 780 Q 520 870 450 870 Q 380 870 320 780 Q 250 650 290 480Z" fill="url(#fur-${p.id})"/>
    <path d="M310 710 Q 370 800 450 820 Q 530 800 590 710 Q 570 890 450 910 Q 330 890 310 710Z" fill="url(#cream-${p.id})"/>
    <path d="M300 560 Q 350 520 400 540 M500 540 Q 550 520 600 560" stroke="${p.mark}" stroke-width="18" fill="none" stroke-linecap="round"/>
    <path d="M330 650 Q 450 700 570 650" stroke="${p.accent}" stroke-width="14" fill="none" opacity=".8"/>
    ${eyes(p, 580)}
    ${snout(p, 690)}
    <g fill="${p.accent}">
      <path d="M270 830 L 220 870 L 275 880Z"/><path d="M285 900 L 235 950 L 300 940Z"/>
      <path d="M630 830 L 680 870 L 625 880Z"/><path d="M615 900 L 665 950 L 600 940Z"/>
    </g>
    <path d="M230 850 Q 180 980 200 1120 L 700 1120 Q 720 980 670 850 Q 570 910 450 910 Q 330 910 230 850Z" fill="url(#fur-${p.id})"/>
  `,
  rabbit: (p) => `
    <path d="M330 470 Q 300 260 320 150 Q 370 210 390 360 Q 400 430 390 480Z" fill="url(#fur-${p.id})"/>
    <path d="M570 470 Q 600 260 580 150 Q 530 210 510 360 Q 500 430 510 480Z" fill="url(#fur-${p.id})"/>
    <path d="M338 440 Q 318 280 330 215 Q 360 265 370 420Z" fill="${p.inner}"/>
    <path d="M562 440 Q 582 280 570 215 Q 540 265 530 420Z" fill="${p.inner}"/>
    <path d="M280 500 Q 330 420 450 420 Q 570 420 620 500 Q 660 670 590 800 Q 520 880 450 880 Q 380 880 310 800 Q 240 670 280 500Z" fill="url(#fur-${p.id})"/>
    <path d="M310 730 Q 370 820 450 830 Q 530 820 590 730 Q 570 900 450 920 Q 330 900 310 730Z" fill="url(#cream-${p.id})"/>
    <path d="M310 470 Q 450 520 590 470" stroke="${p.mark}" stroke-width="18" fill="none" stroke-linecap="round"/>
    ${eyes(p, 590)}
    ${snout(p, 700)}
    <path d="M230 850 Q 180 980 200 1120 L 700 1120 Q 720 980 670 850 Q 570 910 450 910 Q 330 910 230 850Z" fill="url(#fur-${p.id})"/>
  `,
}

const posters = [
  {
    file: 'kitsune',
    variant: 'wolf',
    label: 'MASK STUDY · 01',
    palette: { bg: '#2b1624', glow: '#7c2d52', ink: '#170c14', fur: '#d76d9c', fur2: '#8d3560', cream: '#ffe3ee', cream2: '#e8b2c9', inner: '#f6b7ce', mark: '#54152f', eyeBg: '#1b0d13', accent: '#ffcf6e', accent2: '#f17eae', tongue: '#e25d84' },
  },
  {
    file: 'forja',
    variant: 'dragon',
    label: 'ARMOR CONCEPT · 02',
    palette: { bg: '#14201f', glow: '#345c4f', ink: '#080d0d', fur: '#5d8f7d', fur2: '#2c4b41', cream: '#dfe9d5', cream2: '#a7b79e', inner: '#284039', mark: '#16241f', eyeBg: '#0a0f0e', accent: '#d9ff7a', accent2: '#78b88f', tongue: '#e38c86' },
  },
  {
    file: 'tinta',
    variant: 'feline',
    label: 'CHARACTER STUDY · 03',
    palette: { bg: '#241a16', glow: '#7b3e2d', ink: '#120c09', fur: '#d08358', fur2: '#8d4d31', cream: '#ffe8d0', cream2: '#e4b894', inner: '#f0bf9c', mark: '#5c2a19', eyeBg: '#160d09', accent: '#ffb347', accent2: '#d6683b', tongue: '#d96b79' },
  },
  {
    file: 'pixel',
    variant: 'rabbit',
    label: 'DIGITAL PORTRAIT · 04',
    palette: { bg: '#151d2c', glow: '#2d4f8c', ink: '#080c14', fur: '#7a9fe8', fur2: '#3b5ea6', cream: '#eef4ff', cream2: '#b8c9ec', inner: '#f0b6c9', mark: '#263d6b', eyeBg: '#080d16', accent: '#8ff5cf', accent2: '#5b8ee8', tongue: '#e5809c' },
  },
  {
    file: 'lunar',
    variant: 'feline',
    label: 'COSTUME STUDY · 05',
    palette: { bg: '#1c1826', glow: '#5b3f8f', ink: '#0c0912', fur: '#9a83d6', fur2: '#57418d', cream: '#f0e9ff', cream2: '#c7b6e8', inner: '#e7c8f6', mark: '#39285c', eyeBg: '#0b0812', accent: '#f2d06b', accent2: '#a67de0', tongue: '#d97f9a' },
  },
  {
    file: 'cobalto',
    variant: 'wolf',
    label: 'SUIT CONCEPT · 06',
    palette: { bg: '#101c28', glow: '#245d80', ink: '#060c11', fur: '#4c93b8', fur2: '#22546d', cream: '#e4f4f7', cream2: '#a9cdd6', inner: '#b9dbe4', mark: '#12384b', eyeBg: '#050c10', accent: '#9cf0ff', accent2: '#3c8fb4', tongue: '#dd7f92' },
  },
  {
    file: 'ember',
    variant: 'dragon',
    label: 'PROP CONCEPT · 07',
    palette: { bg: '#27160f', glow: '#8f4520', ink: '#120906', fur: '#b96b3d', fur2: '#6e3520', cream: '#f7dfc4', cream2: '#cfa07c', inner: '#4d2415', mark: '#481f10', eyeBg: '#120905', accent: '#ffd166', accent2: '#e06d3a', tongue: '#d96d62' },
  },
  {
    file: 'verdant',
    variant: 'rabbit',
    label: 'ILLUSTRATION · 08',
    palette: { bg: '#131f17', glow: '#33663e', ink: '#070d09', fur: '#6fa86f', fur2: '#37603d', cream: '#eaf5dd', cream2: '#b3cfa2', inner: '#efc6d0', mark: '#26492c', eyeBg: '#07100a', accent: '#d7f26d', accent2: '#5fa06c', tongue: '#d8808f' },
  },
]

for (const [index, poster] of posters.entries()) {
  const p = { ...poster.palette, id: poster.file }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200" width="900" height="1200" role="img">
  ${defs(p.id, p)}
  <rect width="900" height="1200" fill="url(#bg-${p.id})"/>
  <rect width="900" height="1200" fill="url(#dots-${p.id})"/>
  <circle cx="${index % 2 ? 720 : 170}" cy="${260 + index * 12}" r="210" fill="${p.accent}" opacity=".16" filter="url(#soft-${p.id})"/>
  <circle cx="${index % 2 ? 180 : 730}" cy="900" r="190" fill="${p.fur}" opacity=".18" filter="url(#soft-${p.id})"/>
  <g transform="translate(0 40)">
    ${variants[poster.variant](p)}
  </g>
  <g opacity=".9">
    <path d="M70 1050 H 190" stroke="${p.cream}" stroke-width="2"/>
    <text x="70" y="1090" fill="${p.cream}" font-family="ui-monospace, monospace" font-size="20" letter-spacing="5">${poster.label}</text>
    <text x="70" y="1130" fill="${p.accent}" font-family="ui-monospace, monospace" font-size="15" letter-spacing="3">FICTIONAL PORTFOLIO / FURRIFY</text>
  </g>
  <g opacity=".55" stroke="${p.cream}" stroke-width="2" fill="none">
    <path d="M760 90 h70 v70 M760 160 h70"/>
    <circle cx="795" cy="125" r="8"/>
  </g>
  <rect width="900" height="1200" filter="url(#grain-${p.id})" opacity=".5"/>
</svg>`
  await writeFile(`${out}/${poster.file}.svg`, svg)
  console.log('wrote', poster.file)
}
