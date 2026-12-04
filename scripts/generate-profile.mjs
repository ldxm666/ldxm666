#!/usr/bin/env node
/**
 * Minimalist Editorial GitHub Profile Generator for 晓屿. (@ldxm666).
 *
 * Design principles:
 * - Native 840px width (1:1 match to GitHub README column — zero downscaling blur)
 * - Dual theme (Dark + Light SVGs served via <picture>)
 * - High-contrast Swiss typographic hierarchy, generous negative space
 * - Ultra-restrained motion: single 1px top-edge hairline sheen + calm breathing status dot
 * - Zero visual noise behind text; body copy & links live in crisp native Markdown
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
    bgTop: '#111317',
    bgBottom: '#0B0C0F',
    border: '#23262E',
    divider: '#1E2128',
    textPrimary: '#F5F6F8',
    textSecondary: '#B2B8C4',
    textMuted: '#868D9B',
    pillBg: '#15181F',
    pillBorder: '#262A34',
    sheen: '#FFFFFF',
    sheenOpacity: '0.55',
    dot: '#10B981',
    barTrack: '#1A1D24',
    swatches: ['#F4F4F5', '#7DD3FC', '#A1A1AA', '#64748B', '#52525B', '#3F3F46'],
  },
  light: {
    bgTop: '#FFFFFF',
    bgBottom: '#F8F9FA',
    border: '#E5E7EB',
    divider: '#ECEEF2',
    textPrimary: '#0B0D12',
    textSecondary: '#4B5563',
    textMuted: '#717886',
    pillBg: '#F3F4F6',
    pillBorder: '#E5E7EB',
    sheen: '#111827',
    sheenOpacity: '0.22',
    dot: '#059669',
    barTrack: '#ECEEF2',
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
          contributionCalendar { totalContributions }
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

function buildHeaderSvg(user, mode) {
  const t = THEMES[mode];
  const sinceYear = user.createdAt ? new Date(user.createdAt).getUTCFullYear() : 2022;
  const displayName = user.name || '晓屿.';
  const handle = `@${user.login || USERNAME}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 186" width="840" height="186" role="img" aria-label="${esc(displayName)} (${esc(handle)})">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${t.bgTop}"/>
      <stop offset="100%" stop-color="${t.bgBottom}"/>
    </linearGradient>
    <linearGradient id="topSheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${t.sheen}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${t.sheen}" stop-opacity="${t.sheenOpacity}"/>
      <stop offset="100%" stop-color="${t.sheen}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="cardClip">
      <rect x="0.5" y="0.5" width="839" height="185" rx="14"/>
    </clipPath>
  </defs>

  <g clip-path="url(#cardClip)">
    <rect width="840" height="186" fill="url(#bg)"/>

    <!-- Single quiet architectural 1px top-edge highlight -->
    <rect x="-240" y="0" width="240" height="1.5" fill="url(#topSheen)">
      <animate attributeName="x" values="-240;900" dur="10s" repeatCount="indefinite"/>
    </rect>

    <!-- Eyebrow -->
    <text x="36" y="42"
      font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
      font-size="11" font-weight="500" letter-spacing="1.6" fill="${t.textMuted}">SYSTEMS · ANDROID KERNEL · AI TOOLING</text>

    <!-- Active status pill (top-right) -->
    <g transform="translate(716, 24)">
      <rect width="88" height="26" rx="13" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1"/>
      <circle cx="15" cy="13" r="3.2" fill="${t.dot}">
        <animate attributeName="opacity" values="1;0.38;1" dur="3.4s" repeatCount="indefinite"/>
      </circle>
      <text x="27" y="17"
        font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
        font-size="10.5" font-weight="600" letter-spacing="1" fill="${t.textSecondary}">ACTIVE</text>
    </g>

    <!-- Primary Editorial Name + Handle -->
    <text x="36" y="92"
      font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif"
      font-size="34" font-weight="700" letter-spacing="-0.6" fill="${t.textPrimary}">${esc(displayName)}</text>
    <text x="128" y="90"
      font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
      font-size="15.5" font-weight="500" fill="${t.textMuted}">${esc(handle)}</text>

    <!-- Clear single-line role description -->
    <text x="36" y="124"
      font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif"
      font-size="14.5" font-weight="400" fill="${t.textSecondary}">底层系统与内核研究 · Android 逆向与 LSPosed 生态 · AI Agent 基础设施</text>

    <!-- Quiet metadata baseline -->
    <line x1="36" y1="145" x2="804" y2="145" stroke="${t.divider}" stroke-width="1"/>
    <text x="36" y="167"
      font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
      font-size="11" fill="${t.textMuted}">C / C++   ·   eBPF   ·   KernelSU   ·   LSPosed   ·   IDA / Frida   ·   MCP</text>
    <text x="804" y="167" text-anchor="end"
      font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
      font-size="11" fill="${t.textMuted}">SINCE ${sinceYear}</text>
  </g>

  <rect x="0.5" y="0.5" width="839" height="185" rx="14" fill="none" stroke="${t.border}" stroke-width="1"/>
</svg>
`;
}

function buildMetricsSvg(stats, topLangs, mode) {
  const t = THEMES[mode];
  const langGrand = Math.max(1, topLangs.reduce((sum, item) => sum + item.size, 0));

  const metricCells = [
    { label: 'TOTAL STARS', value: fmt(stats.totalStars), x: 36, y: 84 },
    { label: 'YEARLY COMMITS', value: fmt(stats.yearlyContribs), x: 232, y: 84 },
    { label: 'PUBLIC REPOS', value: fmt(stats.publicRepos), x: 36, y: 148 },
    { label: 'FOLLOWERS', value: fmt(stats.followers), x: 232, y: 148 },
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

  // Segmented language bar
  const barX = 456;
  const barY = 58;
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
      const ly = 96 + row * 31;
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

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 184" width="840" height="184" role="img" aria-label="GitHub Activity &amp; Languages for @${esc(USERNAME)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${t.bgTop}"/>
      <stop offset="100%" stop-color="${t.bgBottom}"/>
    </linearGradient>
    <linearGradient id="barSheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${t.sheen}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${t.sheen}" stop-opacity="${t.sheenOpacity}"/>
      <stop offset="100%" stop-color="${t.sheen}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="cardClip">
      <rect x="0.5" y="0.5" width="839" height="183" rx="14"/>
    </clipPath>
    <clipPath id="langClip">
      <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="3.5"/>
    </clipPath>
  </defs>

  <g clip-path="url(#cardClip)">
    <rect width="840" height="184" fill="url(#bg)"/>

    <!-- Left column: Overview -->
    <text x="36" y="38"
      font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
      font-size="11" font-weight="500" letter-spacing="1.6" fill="${t.textMuted}">GITHUB OVERVIEW</text>
    ${metricsXml}

    <!-- Clean vertical hairline divider -->
    <line x1="420" y1="24" x2="420" y2="160" stroke="${t.divider}" stroke-width="1"/>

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

  <rect x="0.5" y="0.5" width="839" height="183" rx="14" fill="none" stroke="${t.border}" stroke-width="1"/>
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

  const stats = {
    totalStars: repos.reduce((sum, r) => sum + (r.stargazerCount || 0), 0),
    totalForks: repos.reduce((sum, r) => sum + (r.forkCount || 0), 0),
    publicRepos: user.repositories.totalCount || repos.length,
    followers: user.followers?.totalCount || 0,
    yearlyContribs:
      user.contributionsCollection?.contributionCalendar?.totalContributions ||
      user.contributionsCollection?.totalCommitContributions ||
      0,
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
  fs.writeFileSync(path.join(assetsDir, 'metrics-dark.svg'), buildMetricsSvg(stats, topLangs, 'dark'), 'utf8');
  fs.writeFileSync(path.join(assetsDir, 'metrics-light.svg'), buildMetricsSvg(stats, topLangs, 'light'), 'utf8');
  fs.writeFileSync(path.join(ROOT, 'README.md'), buildReadme(repoMap), 'utf8');

  console.log(
    `Generated minimalist dark/light SVGs & README.md for @${user.login}: ` +
      `${stats.totalStars} stars, ${stats.yearlyContribs} contribs, ${stats.publicRepos} repos, ${stats.followers} followers, ` +
      `top langs=${topLangs.map((l) => l.name).join('/')}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
