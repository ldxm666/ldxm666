#!/usr/bin/env node
/**
 * Minimalist Editorial × Subtle Tactile Motion GitHub Profile Generator for 晓屿. (@ldxm666).
 *
 * Design principles:
 * - Native 840px width (1:1 match to GitHub README column — zero downscaling blur)
 * - Dual theme (Dark + Light SVGs via <picture>)
 * - Effortless scannability: crisp high-contrast text & native Markdown tables
 * - Subtle, restrained visual craft (never competing with typography):
 *     1) Soft peripheral brushed-metal ambient glow in open negative space
 *     2) Quiet 1px machined-edge rim shimmer along card top/bottom hairlines
 *     3) Delicate dual-curve harmonic ribbon + gliding micro-photon in header right negative space
 *     4) Subtle metallic platinum sheen across headline + pulsing halo on ACTIVE indicator
 *     5) Real 16-week GitHub contribution sparkline + slow vertical divider shimmer + bar sheen
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const USERNAME = process.env.GITHUB_USERNAME || 'ldxm666';

const THEMES = {
  dark: {
    bgTop: '#111318',
    bgBottom: '#0A0B0E',
    border: '#242832',
    divider: '#1E222B',
    textPrimary: '#F5F7FA',
    textSecondary: '#B3BAC6',
    textMuted: '#868E9C',
    titleBase: '#E4E8F0',
    titleHi: '#FFFFFF',
    titleTint: '#BAE6FD',
    pillBg: '#141820',
    pillBorder: '#272C37',
    sheen: '#FFFFFF',
    sheenOpacity: '0.52',
    sheenSub: '0.28',
    ambientA: '#7DD3FC',
    ambientAOp: '0.075',
    ambientB: '#E2E8F0',
    ambientBOp: '0.055',
    accent: '#7DD3FC',
    accentSoft: '#38BDF8',
    ribbonA: '#94A3B8',
    ribbonB: '#7DD3FC',
    dot: '#10B981',
    barTrack: '#1A1E26',
    swatches: ['#F4F4F5', '#7DD3FC', '#A1A1AA', '#64748B', '#52525B', '#3F3F46'],
  },
  light: {
    bgTop: '#FFFFFF',
    bgBottom: '#F7F8FA',
    border: '#E4E7EC',
    divider: '#EBEEF3',
    textPrimary: '#0B0D12',
    textSecondary: '#4B5563',
    textMuted: '#717886',
    titleBase: '#111827',
    titleHi: '#0284C7',
    titleTint: '#1E293B',
    pillBg: '#F3F5F8',
    pillBorder: '#E2E6ED',
    sheen: '#0284C7',
    sheenOpacity: '0.32',
    sheenSub: '0.18',
    ambientA: '#38BDF8',
    ambientAOp: '0.07',
    ambientB: '#94A3B8',
    ambientBOp: '0.06',
    accent: '#0284C7',
    accentSoft: '#38BDF8',
    ribbonA: '#94A3B8',
    ribbonB: '#0284C7',
    dot: '#059669',
    barTrack: '#ECEEF3',
    swatches: ['#111827', '#0284C7', '#4B5563', '#64748B', '#9CA3AF', '#CBD5E1'],
  },
};

function getToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN.trim();
  return execSync('gh auth token', { encoding: 'utf8' }).trim();
}

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmt(n) {
  return Number(n || 0).toLocaleString('en-US');
}

async function fetchUserData(token) {
  const query = `
    query($login: String!) {
      user(login: $login) {
        name
        login
        createdAt
        followers { totalCount }
        repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC) {
          totalCount
          nodes {
            name
            stargazerCount
            forkCount
            languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
              edges { size node { name } }
            }
          }
        }
        contributionsCollection {
          totalCommitContributions
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays { contributionCount }
            }
          }
        }
      }
    }
  `;

  const resp = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'ldxm666-minimal-profile',
    },
    body: JSON.stringify({ query, variables: { login: USERNAME } }),
  });

  if (!resp.ok) throw new Error(`GitHub GraphQL HTTP ${resp.status}: ${await resp.text()}`);
  const json = await resp.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data.user;
}

/**
 * Builds a clean smooth cubic-bezier sparkline from weekly contribution totals.
 */
function buildSparkline(weeklyTotals, x0, y0, width, height) {
  const values = weeklyTotals.length >= 2 ? weeklyTotals : [0, 1, 0, 2, 1, 3];
  const maxVal = Math.max(1, ...values);
  const stepX = width / (values.length - 1);
  const pts = values.map((v, i) => ({
    x: +(x0 + i * stepX).toFixed(1),
    y: +(y0 + height - (v / maxVal) * (height - 4) - 2).toFixed(1),
  }));

  let lineD = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const cx = +((prev.x + curr.x) / 2).toFixed(1);
    lineD += ` C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
  }
  const last = pts[pts.length - 1];
  const areaD = `${lineD} L ${last.x} ${(y0 + height).toFixed(1)} L ${pts[0].x} ${(y0 + height).toFixed(1)} Z`;
  return { lineD, areaD, last };
}

function buildHeaderSvg(user, mode) {
  const t = THEMES[mode];
  const sinceYear = user.createdAt ? new Date(user.createdAt).getUTCFullYear() : 2022;
  const displayName = user.name || '晓屿.';
  const handle = `@${user.login || USERNAME}`;

  // Delicate minimalist architectural signal ribbon in right negative space (x: 612..804, y: 74..124)
  const curveA = 'M 616 106 C 656 76, 694 124, 734 94 C 760 75, 782 88, 802 82';
  const curveB = 'M 616 116 C 660 94, 700 130, 742 104 C 766 89, 784 98, 802 94';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 190" width="840" height="190" role="img" aria-label="${esc(displayName)} (${esc(handle)})">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="${t.bgTop}"/>
      <stop offset="100%" stop-color="${t.bgBottom}"/>
    </linearGradient>

    <!-- Soft peripheral metallic light wash in right negative space -->
    <radialGradient id="ambientRight" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${t.ambientA}" stop-opacity="${t.ambientAOp}"/>
      <stop offset="55%" stop-color="${t.ambientB}" stop-opacity="${t.ambientBOp}"/>
      <stop offset="100%" stop-color="${t.ambientA}" stop-opacity="0"/>
    </radialGradient>

    <!-- Subtle top & bottom machined-edge rim sheen -->
    <linearGradient id="topSheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${t.sheen}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${t.sheen}" stop-opacity="${t.sheenOpacity}"/>
      <stop offset="100%" stop-color="${t.sheen}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="botSheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${t.accent}" stop-opacity="${t.sheenSub}"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </linearGradient>

    <!-- Subtle liquid-platinum sheen across headline -->
    <linearGradient id="nameSheen" x1="-100%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.titleBase}"/>
      <stop offset="44%" stop-color="${t.textPrimary}"/>
      <stop offset="50%" stop-color="${t.titleHi}"/>
      <stop offset="56%" stop-color="${t.titleTint}"/>
      <stop offset="100%" stop-color="${t.titleBase}"/>
      <animate attributeName="x1" values="-120%;120%" dur="8.5s" repeatCount="indefinite"/>
      <animate attributeName="x2" values="0%;240%" dur="8.5s" repeatCount="indefinite"/>
    </linearGradient>

    <!-- Fade mask for minimalist right-hand harmonic ribbon -->
    <linearGradient id="ribbonFade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${t.ribbonA}" stop-opacity="0"/>
      <stop offset="28%" stop-color="${t.ribbonA}" stop-opacity="0.32"/>
      <stop offset="76%" stop-color="${t.ribbonB}" stop-opacity="0.48"/>
      <stop offset="100%" stop-color="${t.ribbonB}" stop-opacity="0.08"/>
    </linearGradient>

    <filter id="microGlow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="1.8" result="b"/>
      <feMerge>
        <feMergeNode in="b"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>

    <clipPath id="cardClip">
      <rect x="0.5" y="0.5" width="839" height="189" rx="14"/>
    </clipPath>
  </defs>

  <g clip-path="url(#cardClip)">
    <rect width="840" height="190" fill="url(#bg)"/>

    <!-- Whisper-soft breathing ambient glow anchored in right negative space -->
    <ellipse cx="730" cy="86" rx="220" ry="118" fill="url(#ambientRight)">
      <animate attributeName="cx" values="710;756;710" dur="16s" repeatCount="indefinite"/>
      <animate attributeName="cy" values="78;98;78" dur="16s" repeatCount="indefinite"/>
    </ellipse>

    <!-- Quiet machined 1px rim highlights (top & counter-gliding bottom) -->
    <rect x="-220" y="0" width="220" height="1.5" fill="url(#topSheen)">
      <animate attributeName="x" values="-220;900" dur="9.5s" repeatCount="indefinite"/>
    </rect>
    <rect x="900" y="188.5" width="180" height="1.5" fill="url(#botSheen)">
      <animate attributeName="x" values="900;-220" dur="13s" repeatCount="indefinite"/>
    </rect>

    <!-- Delicate minimalist harmonic ribbon in open right negative space -->
    <g opacity="0.9">
      <path d="${curveB}" fill="none" stroke="url(#ribbonFade)" stroke-width="1" stroke-linecap="round" opacity="0.55"/>
      <path id="heroCurve" d="${curveA}" fill="none" stroke="url(#ribbonFade)" stroke-width="1.25" stroke-linecap="round"/>
      <!-- Traveling specular dash gliding quietly along the curve -->
      <path d="${curveA}" fill="none" stroke="${t.accent}" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="28 220" opacity="0.78" filter="url(#microGlow)">
        <animate attributeName="stroke-dashoffset" values="248;0" dur="6.2s" repeatCount="indefinite"/>
      </path>
      <!-- Tiny anchor terminal dot -->
      <circle cx="802" cy="82" r="2.2" fill="${t.accent}" opacity="0.72">
        <animate attributeName="opacity" values="0.35;0.9;0.35" dur="3.6s" repeatCount="indefinite"/>
      </circle>
    </g>

    <!-- Eyebrow -->
    <text x="36" y="42"
      font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
      font-size="11" font-weight="500" letter-spacing="1.6" fill="${t.textMuted}">SYSTEMS · ANDROID KERNEL · AI TOOLING</text>

    <!-- Active status pill (top-right) with delicate breathing halo -->
    <g transform="translate(716, 24)">
      <rect width="88" height="26" rx="13" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1"/>
      <circle cx="15" cy="13" r="3.2" fill="${t.dot}">
        <animate attributeName="opacity" values="1;0.45;1" dur="3.2s" repeatCount="indefinite"/>
      </circle>
      <circle cx="15" cy="13" r="3.2" fill="none" stroke="${t.dot}" stroke-width="1">
        <animate attributeName="r" values="3.2;7.8" dur="3.2s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.55;0" dur="3.2s" repeatCount="indefinite"/>
      </circle>
      <text x="27" y="17"
        font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
        font-size="10.5" font-weight="600" letter-spacing="1" fill="${t.textSecondary}">ACTIVE</text>
    </g>

    <!-- Primary Editorial Name + Handle -->
    <text x="36" y="94"
      font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif"
      font-size="34" font-weight="700" letter-spacing="-0.6" fill="url(#nameSheen)">${esc(displayName)}</text>
    <text x="128" y="92"
      font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
      font-size="15.5" font-weight="500" fill="${t.textMuted}">${esc(handle)}</text>

    <!-- Clear single-line role description -->
    <text x="36" y="126"
      font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif"
      font-size="14.5" font-weight="400" fill="${t.textSecondary}">底层系统与内核研究 · Android 逆向与 LSPosed 生态 · AI Agent 基础设施</text>

    <!-- Quiet metadata baseline -->
    <line x1="36" y1="148" x2="804" y2="148" stroke="${t.divider}" stroke-width="1"/>
    <text x="36" y="170"
      font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
      font-size="11" fill="${t.textMuted}">C / C++   ·   eBPF   ·   KernelSU   ·   LSPosed   ·   IDA / Frida   ·   MCP</text>
    <text x="804" y="170" text-anchor="end"
      font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
      font-size="11" fill="${t.textMuted}">SINCE ${sinceYear}</text>
  </g>

  <rect x="0.5" y="0.5" width="839" height="189" rx="14" fill="none" stroke="${t.border}" stroke-width="1"/>
</svg>
`;
}

function buildMetricsSvg(stats, topLangs, weeklyTotals, mode) {
  const t = THEMES[mode];
  const langGrand = Math.max(1, topLangs.reduce((sum, item) => sum + item.size, 0));

  const metricCells = [
    { label: 'TOTAL STARS', value: fmt(stats.totalStars), x: 36, y: 86 },
    { label: 'YEARLY COMMITS', value: fmt(stats.yearlyContribs), x: 232, y: 86 },
    { label: 'PUBLIC REPOS', value: fmt(stats.publicRepos), x: 36, y: 150 },
    { label: 'FOLLOWERS', value: fmt(stats.followers), x: 232, y: 150 },
  ];

  const metricsXml = metricCells
    .map(
      (cell) => `
    <text x="${cell.x}" y="${cell.y}"
      font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
      font-size="26" font-weight="600" letter-spacing="-0.5" fill="${t.textPrimary}">${esc(cell.value)}</text>
    <text x="${cell.x}" y="${cell.y + 18}"
      font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
      font-size="10.5" font-weight="500" letter-spacing="1" fill="${t.textMuted}">${cell.label}</text>`,
    )
    .join('');

  // Real 16-week contribution sparkline (sits cleanly right of GITHUB OVERVIEW eyebrow)
  const spark = buildSparkline(weeklyTotals, 272, 22, 114, 22);

  // Segmented language bar
  const barX = 456;
  const barY = 60;
  const barW = 348;
  const barH = 7;
  let curX = barX;
  const barSegments = topLangs
    .map((lang, idx) => {
      const pct = (lang.size / langGrand) * 100;
      const segW =
        idx === topLangs.length - 1
          ? Math.max(3, barX + barW - curX)
          : Math.max(4, (pct / 100) * barW);
      const color = t.swatches[idx % t.swatches.length];
      const rect = `<rect x="${curX.toFixed(1)}" y="${barY}" width="${segW.toFixed(1)}" height="${barH}" fill="${color}"/>`;
      curX += segW;
      return rect;
    })
    .join('\n      ');

  const legendXml = topLangs
    .map((lang, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const lx = 456 + col * 184;
      const ly = 98 + row * 31;
      const pct = ((lang.size / langGrand) * 100).toFixed(1);
      const dotColor = t.swatches[idx % t.swatches.length];
      return `
    <g transform="translate(${lx}, ${ly})">
      <circle cx="4" cy="-4.5" r="3.5" fill="${dotColor}"/>
      <text x="16" y="0"
        font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
        font-size="13" font-weight="500" fill="${t.textPrimary}">${esc(lang.name)}</text>
      <text x="164" y="0" text-anchor="end"
        font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
        font-size="12" fill="${t.textMuted}">${pct}%</text>
    </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 188" width="840" height="188" role="img" aria-label="GitHub Activity &amp; Languages for @${esc(USERNAME)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="${t.bgTop}"/>
      <stop offset="100%" stop-color="${t.bgBottom}"/>
    </linearGradient>

    <radialGradient id="ambientCorner" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${t.ambientA}" stop-opacity="${t.ambientAOp}"/>
      <stop offset="100%" stop-color="${t.ambientA}" stop-opacity="0"/>
    </radialGradient>

    <linearGradient id="topSheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${t.sheen}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${t.sheen}" stop-opacity="${t.sheenOpacity}"/>
      <stop offset="100%" stop-color="${t.sheen}" stop-opacity="0"/>
    </linearGradient>

    <linearGradient id="barSheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${t.sheen}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${t.sheen}" stop-opacity="${t.sheenOpacity}"/>
      <stop offset="100%" stop-color="${t.sheen}" stop-opacity="0"/>
    </linearGradient>

    <linearGradient id="sparkArea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </linearGradient>

    <clipPath id="cardClip">
      <rect x="0.5" y="0.5" width="839" height="187" rx="14"/>
    </clipPath>
    <clipPath id="langClip">
      <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="3.5"/>
    </clipPath>
  </defs>

  <g clip-path="url(#cardClip)">
    <rect width="840" height="188" fill="url(#bg)"/>

    <!-- Whisper-soft ambient sheen in lower-right corner -->
    <ellipse cx="770" cy="170" rx="200" ry="90" fill="url(#ambientCorner)">
      <animate attributeName="cx" values="740;790;740" dur="18s" repeatCount="indefinite"/>
    </ellipse>

    <!-- Matching machined 1px top-edge highlight -->
    <rect x="-220" y="0" width="220" height="1.5" fill="url(#topSheen)">
      <animate attributeName="x" values="-220;900" dur="11.5s" begin="2.5s" repeatCount="indefinite"/>
    </rect>

    <!-- Left column: Overview + real 16-week sparkline -->
    <text x="36" y="38"
      font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
      font-size="11" font-weight="500" letter-spacing="1.6" fill="${t.textMuted}">GITHUB OVERVIEW</text>

    <g opacity="0.92">
      <path d="${spark.areaD}" fill="url(#sparkArea)"/>
      <path d="${spark.lineD}" fill="none" stroke="${t.accent}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" opacity="0.82"/>
      <circle cx="${spark.last.x}" cy="${spark.last.y}" r="2.3" fill="${t.accent}">
        <animate attributeName="opacity" values="1;0.35;1" dur="2.8s" repeatCount="indefinite"/>
      </circle>
    </g>

    ${metricsXml}

    <!-- Clean vertical hairline divider with slow quiet specular pulse -->
    <line x1="420" y1="24" x2="420" y2="164" stroke="${t.divider}" stroke-width="1"/>
    <line x1="420" y1="24" x2="420" y2="164" stroke="${t.accent}" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="24 140" opacity="0.52">
      <animate attributeName="stroke-dashoffset" values="164;0" dur="7.2s" repeatCount="indefinite"/>
    </line>

    <!-- Right column: Languages -->
    <text x="456" y="38"
      font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
      font-size="11" font-weight="500" letter-spacing="1.6" fill="${t.textMuted}">TOP LANGUAGES</text>

    <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="3.5" fill="${t.barTrack}"/>
    <g clip-path="url(#langClip)">
      ${barSegments}
      <rect x="${barX - 90}" y="${barY}" width="90" height="${barH}" fill="url(#barSheen)">
        <animate attributeName="x" values="${barX - 90};${barX + barW + 40}" dur="7.5s" repeatCount="indefinite"/>
      </rect>
    </g>
    ${legendXml}
  </g>

  <rect x="0.5" y="0.5" width="839" height="187" rx="14" fill="none" stroke="${t.border}" stroke-width="1"/>
</svg>
`;
}

function buildReadme(repoMap) {
  const starCell = (name) => {
    const count = repoMap.get(name)?.stargazerCount ?? 0;
    return count > 0 ? `★ ${fmt(count)}` : '—';
  };

  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/header-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./assets/header-light.svg" />
  <img src="./assets/header-dark.svg" alt="晓屿. (@ldxm666)" width="100%" />
</picture>

<br/>

### Focus

| Area | Stack |
| :--- | :--- |
| **Systems & Kernel** | \`C / C++20\` · \`Win32 Native\` · \`Linux eBPF\` · \`KernelSU\` · \`Android GKI2\` |
| **Android & LSPosed** | \`libxposed API 102\` · \`Kotlin\` · \`Java\` · \`Smali\` · \`DexKit\` · \`JADX\` |
| **Reverse Engineering** | \`IDA Pro\` · \`Ghidra\` · \`REA\` · \`Frida\` · \`x64dbg\` · \`ELF / PE / Native SO\` |
| **AI Agent & MCP** | \`Dynamic MCP Routing\` · \`Context Compression\` · \`Node.js\` · \`Python\` |

<br/>

### Selected Work

| Project | Description | Stack | Stars |
| :--- | :--- | :--- | ---: |
| **[MapAdKiller](https://github.com/ldxm666/MapAdKiller)** | 高德 / 百度 / 腾讯地图去广告与 UI 深度定制（libxposed API 102） | \`Kotlin\` | ${starCell('MapAdKiller')} |
| **[mcp-tool-gate](https://github.com/ldxm666/mcp-tool-gate)** | 跨 Agent 动态 MCP 工具路由网关 · 按需加载，节省 97%+ Token | \`Node.js\` | ${starCell('mcp-tool-gate')} |
| **[android-root-mcp](https://github.com/ldxm666/android-root-mcp)** | Root 安卓语义控件树、原生输入守护与 LSPosed 调试 MCP | \`Python\` | ${starCell('android-root-mcp')} |
| **[TeleVip-Desktop](https://github.com/ldxm666/TeleVip-Desktop)** | Telegram Windows 原生高性能桌面端增强工具 | \`C++\` | ${starCell('TeleVip-Desktop')} |
| **[CellularPro-Unlocker](https://github.com/ldxm666/CellularPro-Unlocker)** | CellularPro 会员解锁模块 · 兼容 KernelSU / Magisk 与 LSPosed | \`Java\` | ${starCell('CellularPro-Unlocker')} |
| **[Scene-Port-Hider](https://github.com/ldxm666/Scene-Port-Hider-by-eBPF)** | 内核态 eBPF 隐藏 Scene 运行时端口 | \`eBPF\` | ${starCell('Scene-Port-Hider-by-eBPF')} |

<br/>

### Activity

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/metrics-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./assets/metrics-light.svg" />
  <img src="./assets/metrics-dark.svg" alt="GitHub Activity & Languages" width="100%" />
</picture>

<br/>

<div align="center">
<sub>晓屿. · <a href="https://github.com/ldxm666">@ldxm666</a> · Craft with precision.</sub>
</div>
`;
}

async function main() {
  const token = getToken();
  const user = await fetchUserData(token);
  const repos = user.repositories.nodes || [];
  const repoMap = new Map(repos.map((r) => [r.name, r]));

  const cal = user.contributionsCollection?.contributionCalendar;
  const allWeeks = (cal?.weeks || []).map((w) =>
    (w.contributionDays || []).reduce((sum, d) => sum + (d.contributionCount || 0), 0),
  );
  const recent16Weeks = allWeeks.slice(-16);

  const stats = {
    totalStars: repos.reduce((sum, r) => sum + (r.stargazerCount || 0), 0),
    totalForks: repos.reduce((sum, r) => sum + (r.forkCount || 0), 0),
    publicRepos: user.repositories.totalCount || repos.length,
    followers: user.followers?.totalCount || 0,
    yearlyContribs:
      cal?.totalContributions || user.contributionsCollection?.totalCommitContributions || 0,
  };

  // Language totals across owned public repos (exclude profile repo itself)
  const langTotals = new Map();
  for (const r of repos) {
    if (r.name.toLowerCase() === USERNAME.toLowerCase()) continue;
    for (const edge of r.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name) continue;
      const prev = langTotals.get(name) || { name, size: 0 };
      prev.size += edge.size || 0;
      langTotals.set(name, prev);
    }
  }
  const topLangs = [...langTotals.values()].sort((a, b) => b.size - a.size).slice(0, 6);

  const assetsDir = path.join(ROOT, 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });

  fs.writeFileSync(path.join(assetsDir, 'header-dark.svg'), buildHeaderSvg(user, 'dark'), 'utf8');
  fs.writeFileSync(path.join(assetsDir, 'header-light.svg'), buildHeaderSvg(user, 'light'), 'utf8');
  fs.writeFileSync(
    path.join(assetsDir, 'metrics-dark.svg'),
    buildMetricsSvg(stats, topLangs, recent16Weeks, 'dark'),
    'utf8',
  );
  fs.writeFileSync(
    path.join(assetsDir, 'metrics-light.svg'),
    buildMetricsSvg(stats, topLangs, recent16Weeks, 'light'),
    'utf8',
  );
  fs.writeFileSync(path.join(ROOT, 'README.md'), buildReadme(repoMap), 'utf8');

  console.log(
    `Generated refined dark/light SVGs & README.md for @${user.login}: ` +
      `${stats.totalStars} stars, ${stats.yearlyContribs} contribs, 16w=[${recent16Weeks.join(',')}]`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
