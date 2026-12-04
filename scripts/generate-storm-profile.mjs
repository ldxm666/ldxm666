#!/usr/bin/env node
/**
 * Full-Page High-Voltage Fractal Lightning Profile Generator for 晓屿. (@ldxm666).
 *
 * Generates ONE continuous, edge-to-edge animated SVG canvas (`assets/storm-profile.svg`,
 * 1200 x 1460) where realistic 3-layer fractal lightning bolts, branching forks,
 * Tesla conduit arcs, and synchronized thunder sheet-flashes span the ENTIRE page
 * from top to bottom — powered by real live GitHub GraphQL stats.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const USERNAME = process.env.GITHUB_USERNAME || 'ldxm666';

function getToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN.trim();
  return execSync('gh auth token', { encoding: 'utf8' }).trim();
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fmt(n) {
  return Number(n || 0).toLocaleString('en-US');
}

// Deterministic seeded PRNG (Mulberry32) for crisp, reproducible fractal lightning
function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Midpoint-displacement fractal lightning path generator.
 * Returns an array of { x, y } vertices from (x1, y1) to (x2, y2).
 */
function fractalPath(x1, y1, x2, y2, jitter, depth, rng) {
  let pts = [
    { x: x1, y: y1 },
    { x: x2, y: y2 },
  ];
  let disp = jitter;
  for (let d = 0; d < depth; d++) {
    const next = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      // Perpendicular normal displacement
      const nx = -dy / len;
      const ny = dx / len;
      const offset = (rng() - 0.5) * 2 * disp;
      next.push({ x: mx + nx * offset, y: my + ny * offset });
      next.push(b);
    }
    pts = next;
    disp *= 0.56;
  }
  return pts;
}

function ptsToPathD(pts) {
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

/**
 * Build a complete multi-fork 3-layer lightning strike group with realistic
 * double-flash thunder opacity animation.
 */
function buildLightningSystem(cfg) {
  const rng = createRng(cfg.seed);
  const mainPts = fractalPath(cfg.x1, cfg.y1, cfg.x2, cfg.y2, cfg.jitter, cfg.depth || 4, rng);
  const mainD = ptsToPathD(mainPts);

  // Generate secondary & tertiary branching forks off vertices along the main bolt
  const branches = [];
  const branchCount = cfg.branches || 5;
  for (let b = 0; b < branchCount; b++) {
    const idx = Math.max(2, Math.min(mainPts.length - 3, Math.floor(((b + 0.6) / (branchCount + 0.5)) * mainPts.length)));
    const origin = mainPts[idx];
    const dirSign = b % 2 === 0 ? 1 : -1;
    const bx = origin.x + dirSign * (65 + rng() * 135) + (cfg.branchDriftX || 0);
    const by = origin.y + (cfg.horizontal ? dirSign * (45 + rng() * 90) : 95 + rng() * 185);
    const bPts = fractalPath(origin.x, origin.y, bx, by, cfg.jitter * 0.42, 3, rng);
    branches.push({ d: ptsToPathD(bPts), width: 1.9 });

    // Tertiary twig
    if (rng() > 0.35 && bPts.length > 4) {
      const subOrigin = bPts[Math.floor(bPts.length * 0.5)];
      const sx = subOrigin.x + (rng() - 0.5) * 110;
      const sy = subOrigin.y + (cfg.horizontal ? (rng() - 0.5) * 80 : 50 + rng() * 95);
      const sPts = fractalPath(subOrigin.x, subOrigin.y, sx, sy, cfg.jitter * 0.25, 2, rng);
      branches.push({ d: ptsToPathD(sPts), width: 1.05 });
    }
  }

  const outerColor = cfg.outerColor || '#06b6d4';
  const midColor = cfg.midColor || '#38bdf8';
  const coreColor = cfg.coreColor || '#f0f9ff';
  const dur = cfg.dur || '5.2s';
  const begin = cfg.begin || '0s';
  const mainW = cfg.mainWidth || 2.6;

  // Realistic lightning: faint crackling ionized trail (0.14) -> snap strike (1.0) -> dip (0.28) -> restrike (0.98) -> afterglow -> faint trail
  // Guarantees non-stop full-page electric energy from millisecond 0 while preserving dramatic thunder flashes!
  const anim = `<animate attributeName="opacity" values="0.14;0.14;1;0.26;0.98;0.52;0.2;0.14;0.14" keyTimes="0;0.04;0.06;0.085;0.11;0.16;0.23;0.3;1" dur="${dur}" begin="${begin}" repeatCount="indefinite"/>`;

  const flashXml = cfg.flashCx !== undefined
    ? `<ellipse cx="${cfg.flashCx}" cy="${cfg.flashCy}" rx="${cfg.flashRx || 520}" ry="${cfg.flashRy || 420}" fill="url(#${cfg.flashGrad || 'flashCyan'})" opacity="0">
        <animate attributeName="opacity" values="0;0;0.28;0.06;0.22;0.07;0;0" keyTimes="0;0.04;0.06;0.085;0.11;0.18;0.28;1" dur="${dur}" begin="${begin}" repeatCount="indefinite"/>
      </ellipse>`
    : '';

  return `
  <g id="${esc(cfg.id)}">
    ${flashXml}
    <g opacity="0.14">
      ${anim}
      <!-- Wide plasma halo -->
      <path d="${mainD}" fill="none" stroke="${outerColor}" stroke-width="${(mainW * 5.2).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" opacity="0.28" filter="url(#megaGlow)"/>
      <!-- Ionized sheath -->
      <path d="${mainD}" fill="none" stroke="${midColor}" stroke-width="${(mainW * 1.9).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" opacity="0.9" filter="url(#boltGlow)"/>
      <!-- White-hot core -->
      <path d="${mainD}" fill="none" stroke="${coreColor}" stroke-width="${(mainW * 0.72).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>
      ${branches
        .map(
          (br) => `
      <path d="${br.d}" fill="none" stroke="${midColor}" stroke-width="${(br.width * 2.0).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" opacity="0.6" filter="url(#boltGlow)"/>
      <path d="${br.d}" fill="none" stroke="${coreColor}" stroke-width="${(br.width * 0.65).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>`,
        )
        .join('')}
    </g>
  </g>`;
}

/**
 * Continuous crackling plasma arc (subtle always-alive electric energy vein)
 */
function buildPlasmaConduit(d, color, dur, begin) {
  return `
    <path d="${d}" fill="none" stroke="${color}" stroke-width="1.2" opacity="0.16"/>
    <path d="${d}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="60 540" filter="url(#boltGlow)" opacity="0.9">
      <animate attributeName="stroke-dashoffset" values="600;0" dur="${dur}" begin="${begin}" repeatCount="indefinite"/>
    </path>`;
}

async function fetchUserData(token) {
  const query = `
    query($login: String!) {
      user(login: $login) {
        name
        login
        followers { totalCount }
        repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC) {
          totalCount
          nodes {
            name
            stargazerCount
            forkCount
            primaryLanguage { name color }
            languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
              edges { size node { name color } }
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
      'User-Agent': 'ldxm666-storm-profile',
    },
    body: JSON.stringify({ query, variables: { login: USERNAME } }),
  });

  if (!resp.ok) throw new Error(`GitHub GraphQL HTTP ${resp.status}: ${await resp.text()}`);
  const json = await resp.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data.user;
}

function computeRank(stars, commits, followers, repos) {
  const score = stars * 1.5 + commits * 0.6 + followers * 3 + repos * 4;
  if (score >= 1200) return { grade: 'S+', pct: 95 };
  if (score >= 700) return { grade: 'A++', pct: 88 };
  if (score >= 350) return { grade: 'A+', pct: 80 };
  if (score >= 150) return { grade: 'A', pct: 72 };
  return { grade: 'B+', pct: 60 };
}

function buildFullPageStormSvg(user) {
  const repos = user.repositories.nodes || [];
  const repoMap = new Map(repos.map((r) => [r.name, r]));
  const totalStars = repos.reduce((s, r) => s + (r.stargazerCount || 0), 0);
  const totalForks = repos.reduce((s, r) => s + (r.forkCount || 0), 0);
  const publicRepos = user.repositories.totalCount || repos.length;
  const followers = user.followers?.totalCount || 0;
  const cc = user.contributionsCollection || {};
  const yearlyContribs = cc.contributionCalendar?.totalContributions || cc.totalCommitContributions || 0;
  const rank = computeRank(totalStars, yearlyContribs, followers, publicRepos);

  // Languages aggregation (exclude profile repo itself)
  const langTotals = new Map();
  for (const r of repos) {
    if (r.name.toLowerCase() === USERNAME.toLowerCase()) continue;
    for (const edge of r.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name) continue;
      const prev = langTotals.get(name) || { name, size: 0, color: edge.node?.color || '#38bdf8' };
      prev.size += edge.size || 0;
      langTotals.set(name, prev);
    }
  }
  const topLangs = [...langTotals.values()].sort((a, b) => b.size - a.size).slice(0, 6);
  const langGrand = Math.max(1, topLangs.reduce((s, l) => s + l.size, 0));

  const starsOf = (name) => repoMap.get(name)?.stargazerCount ?? 0;

  // 7 Full-Page Overlapping Fractal Lightning Strike Systems covering EVERY quadrant & full height (0 -> 1460)
  const backgroundLightning = [
    // 1. Massive Left-Edge Top-to-Bottom Mega-Bolt (y: 0 -> 1460)
    buildLightningSystem({
      id: 'bolt-left-mega',
      seed: 1013,
      x1: 145, y1: -10, x2: 88, y2: 1470,
      jitter: 92, depth: 5, branches: 7, mainWidth: 3.1,
      outerColor: '#06b6d4', midColor: '#38bdf8', coreColor: '#ffffff',
      dur: '4.3s', begin: '0.2s',
      flashCx: 220, flashCy: 460, flashRx: 680, flashRy: 700, flashGrad: 'flashCyan',
    }),
    // 2. Massive Right-Edge Top-to-Bottom Violet-Cyan Mega-Bolt (y: 0 -> 1460)
    buildLightningSystem({
      id: 'bolt-right-mega',
      seed: 2089,
      x1: 1055, y1: -10, x2: 1110, y2: 1470,
      jitter: 95, depth: 5, branches: 7, mainWidth: 3.0,
      outerColor: '#8b5cf6', midColor: '#a78bfa', coreColor: '#f5f3ff',
      dur: '5.7s', begin: '1.9s',
      flashCx: 980, flashCy: 780, flashRx: 680, flashRy: 720, flashGrad: 'flashViolet',
    }),
    // 3. Dramatic Diagonal Cross-Page Thunderstrike (Top-Right -> Center -> Bottom-Left!)
    buildLightningSystem({
      id: 'bolt-diagonal-cross',
      seed: 3347,
      x1: 920, y1: -10, x2: 260, y2: 1470,
      jitter: 115, depth: 5, branches: 8, mainWidth: 2.9,
      outerColor: '#0ea5e9', midColor: '#67e8f9', coreColor: '#ffffff',
      dur: '7.1s', begin: '3.4s',
      flashCx: 600, flashCy: 700, flashRx: 780, flashRy: 680, flashGrad: 'flashCyan',
    }),
    // 4. Upper-Mid Horizontal Plasma Discharge sweeping between Hero & Arsenal (y ~ 348)
    buildLightningSystem({
      id: 'bolt-horiz-1',
      seed: 4421,
      x1: -10, y1: 350, x2: 1210, y2: 344,
      jitter: 34, depth: 5, branches: 5, mainWidth: 2.3, horizontal: true,
      outerColor: '#14b8a6', midColor: '#5eead4', coreColor: '#ffffff',
      dur: '4.9s', begin: '1.1s',
      flashCx: 600, flashCy: 348, flashRx: 640, flashRy: 220, flashGrad: 'flashTeal',
    }),
    // 5. Mid-Page Horizontal Arc sweeping between Arsenal & Featured Repos (y ~ 612)
    buildLightningSystem({
      id: 'bolt-horiz-2',
      seed: 5563,
      x1: 1210, y1: 608, x2: -10, y2: 616,
      jitter: 36, depth: 5, branches: 5, mainWidth: 2.4, horizontal: true,
      outerColor: '#8b5cf6', midColor: '#c4b5fd', coreColor: '#ffffff',
      dur: '6.3s', begin: '2.7s',
      flashCx: 600, flashCy: 612, flashRx: 660, flashRy: 240, flashGrad: 'flashViolet',
    }),
    // 6. Lower Horizontal Arc sweeping between Featured Repos & Telemetry (y ~ 1052)
    buildLightningSystem({
      id: 'bolt-horiz-3',
      seed: 6689,
      x1: -10, y1: 1056, x2: 1210, y2: 1048,
      jitter: 36, depth: 5, branches: 5, mainWidth: 2.3, horizontal: true,
      outerColor: '#06b6d4', midColor: '#38bdf8', coreColor: '#ffffff',
      dur: '5.3s', begin: '0.6s',
      flashCx: 600, flashCy: 1052, flashRx: 660, flashRy: 240, flashGrad: 'flashCyan',
    }),
  ].join('\n');

  // Foreground electric crackle arcs along the margins & section borders (never blocking text!)
  const foregroundArcs = [
    buildLightningSystem({
      id: 'fg-arc-top-rim',
      seed: 7717,
      x1: 28, y1: 18, x2: 1172, y2: 18,
      jitter: 14, depth: 5, branches: 3, mainWidth: 1.7, horizontal: true,
      outerColor: '#06b6d4', midColor: '#67e8f9', coreColor: '#ffffff',
      dur: '3.9s', begin: '0.5s',
    }),
    buildLightningSystem({
      id: 'fg-arc-left-margin',
      seed: 8831,
      x1: 22, y1: 120, x2: 22, y2: 1380,
      jitter: 18, depth: 5, branches: 4, mainWidth: 1.8,
      outerColor: '#22d3ee', midColor: '#7dd3fc', coreColor: '#ffffff',
      dur: '5.1s', begin: '2.3s',
    }),
    buildLightningSystem({
      id: 'fg-arc-right-margin',
      seed: 9949,
      x1: 1178, y1: 120, x2: 1178, y2: 1380,
      jitter: 18, depth: 5, branches: 4, mainWidth: 1.8,
      outerColor: '#8b5cf6', midColor: '#c4b5fd', coreColor: '#ffffff',
      dur: '6.1s', begin: '0.9s',
    }),
    buildLightningSystem({
      id: 'fg-arc-footer',
      seed: 9127,
      x1: 60, y1: 1390, x2: 1140, y2: 1390,
      jitter: 16, depth: 5, branches: 3, mainWidth: 1.8, horizontal: true,
      outerColor: '#14b8a6', midColor: '#5eead4', coreColor: '#ffffff',
      dur: '4.6s', begin: '3.0s',
    }),
  ].join('\n');

  // Ambient electric sparks floating across the whole canvas
  const sparkRng = createRng(4242);
  const sparks = Array.from({ length: 34 }, (_, i) => {
    const sx = (40 + sparkRng() * 1120).toFixed(1);
    const sy = (40 + sparkRng() * 1380).toFixed(1);
    const r = (1.1 + sparkRng() * 1.9).toFixed(1);
    const col = i % 3 === 0 ? '#67e8f9' : i % 3 === 1 ? '#a78bfa' : '#5eead4';
    const dur = (2.1 + sparkRng() * 3.8).toFixed(1) + 's';
    const beg = (sparkRng() * 4).toFixed(1) + 's';
    return `<circle cx="${sx}" cy="${sy}" r="${r}" fill="${col}" filter="url(#boltGlow)">
      <animate attributeName="opacity" values="0.08;0.95;0.1;0.85;0.08" dur="${dur}" begin="${beg}" repeatCount="indefinite"/>
    </circle>`;
  }).join('\n    ');

  // Featured repositories data (6 cards in 2x3 grid)
  const featured = [
    {
      name: 'MapAdKiller',
      tag: 'FLAGSHIP',
      tagColor: '#34d399',
      lang: 'Kotlin · libxposed API 102',
      stars: starsOf('MapAdKiller'),
      desc1: '高德 / 百度 / 腾讯地图去广告 LSPosed 模块',
      desc2: '支持首页、我的页与搜索页深度 UI 定制',
      accent: '#34d399',
    },
    {
      name: 'mcp-tool-gate',
      tag: 'NEW v1.0.0',
      tagColor: '#22d3ee',
      lang: 'Node.js · Zero-Dep MCP',
      stars: starsOf('mcp-tool-gate'),
      desc1: '通用跨 Agent 动态 MCP 工具路由网关',
      desc2: '按需检索 / 最小开启 / 卡住再搜 · 省 99.1% Token',
      accent: '#22d3ee',
    },
    {
      name: 'android-root-mcp',
      tag: 'MCP SERVER',
      tagColor: '#38bdf8',
      lang: 'Python · Root Android',
      stars: starsOf('android-root-mcp'),
      desc1: 'Root 安卓真机语义感知 MCP 驱动引擎',
      desc2: 'OS 原生控件树 + 常驻原生输入守护 · 零 OCR',
      accent: '#38bdf8',
    },
    {
      name: 'TeleVip-Desktop',
      tag: 'NATIVE C++',
      tagColor: '#a78bfa',
      lang: 'C++ · Win32 Hook & UI',
      stars: starsOf('TeleVip-Desktop'),
      desc1: 'Telegram Windows 原生高性能增强工具',
      desc2: 'MIT 桌面端 C++ 源码与动效界面 + 原生 Hook 核心',
      accent: '#a78bfa',
    },
    {
      name: 'CellularPro-Unlocker',
      tag: 'KERNELSU',
      tagColor: '#fbbf24',
      lang: 'Java · KSU / LSPosed',
      stars: starsOf('CellularPro-Unlocker'),
      desc1: 'CellularPro 会员解锁模块',
      desc2: 'KernelSU / Magisk 模块 + LSPosed 入口补全',
      accent: '#fbbf24',
    },
    {
      name: 'Scene-Port-Hider-by-eBPF',
      tag: 'LINUX eBPF',
      tagColor: '#f472b6',
      lang: 'C · eBPF + DSH/AGY Plugins',
      stars: starsOf('Scene-Port-Hider-by-eBPF'),
      desc1: '内核态 eBPF 隐藏 Scene 运行时端口',
      desc2: '+ DeepSeek Harness & Antigravity 模型插件矩阵',
      accent: '#f472b6',
    },
  ];

  const featuredXml = featured
    .map((repo, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 56 + col * 556;
      const y = 668 + row * 120;
      const starBadge = repo.stars > 0 ? `★ ${fmt(repo.stars)}` : '★ NEW';
      return `
    <g transform="translate(${x}, ${y})">
      <rect width="532" height="106" rx="13" fill="#060b16" fill-opacity="0.91" stroke="${repo.accent}" stroke-opacity="0.48" stroke-width="1.2"/>
      <rect x="0" y="14" width="3.5" height="78" rx="2" fill="${repo.accent}" filter="url(#boltGlow)"/>
      <text x="18" y="31" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="16" font-weight="800" fill="#f8fafc">${esc(repo.name)}</text>
      <rect x="${26 + repo.name.length * 9.8}" y="16" width="${repo.tag.length * 7.2 + 16}" height="20" rx="6" fill="${repo.tagColor}" fill-opacity="0.16" stroke="${repo.tagColor}" stroke-opacity="0.5"/>
      <text x="${26 + repo.name.length * 9.8 + (repo.tag.length * 7.2 + 16) / 2}" y="29.5" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10" font-weight="700" fill="${repo.tagColor}">${esc(repo.tag)}</text>
      <text x="514" y="30" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="12.5" font-weight="700" fill="#fde68a">${esc(starBadge)}</text>
      <text x="18" y="54" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif" font-size="12.5" fill="#cbd5e1">${esc(repo.desc1)}</text>
      <text x="18" y="73" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif" font-size="12" fill="#94a3b8">${esc(repo.desc2)}</text>
      <text x="18" y="94" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11" fill="${repo.accent}">${esc(repo.lang)}</text>
    </g>`;
    })
    .join('');

  // Telemetry stats ring math
  const circ = 2 * Math.PI * 44;
  const dashOffset = (circ * (1 - rank.pct / 100)).toFixed(1);

  // Language stacked bar math
  const barW = 476;
  let barX = 28;
  const langBars = topLangs
    .map((l, idx) => {
      const pct = (l.size / langGrand) * 100;
      const w = idx === topLangs.length - 1 ? Math.max(3, 28 + barW - barX) : Math.max(4, (pct / 100) * barW);
      const seg = `<rect x="${barX.toFixed(1)}" y="66" width="${w.toFixed(1)}" height="12" fill="${esc(l.color)}"/>`;
      barX += w;
      return seg;
    })
    .join('\n      ');

  const langLegend = topLangs
    .map((l, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const lx = 28 + col * 246;
      const ly = 110 + row * 32;
      const pct = ((l.size / langGrand) * 100).toFixed(1);
      return `
      <g transform="translate(${lx}, ${ly})">
        <circle cx="5" cy="-4" r="4.5" fill="${esc(l.color)}"/>
        <text x="17" y="0" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="13.5" fill="#e2e8f0">${esc(l.name)}</text>
        <text x="220" y="0" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="12.5" fill="#94a3b8">${pct}%</text>
      </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1460" width="1200" height="1460" role="img" aria-label="晓屿. (@ldxm666) Full-Page High-Voltage Lightning Profile">
  <defs>
    <linearGradient id="stormBg" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stop-color="#03050c"/>
      <stop offset="32%" stop-color="#070d1f"/>
      <stop offset="68%" stop-color="#090b1d"/>
      <stop offset="100%" stop-color="#030712"/>
    </linearGradient>
    <linearGradient id="neonTitle" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#22d3ee"/>
      <stop offset="48%" stop-color="#5eead4"/>
      <stop offset="100%" stop-color="#a78bfa"/>
    </linearGradient>
    <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#22d3ee"/>
      <stop offset="50%" stop-color="#34d399"/>
      <stop offset="100%" stop-color="#a78bfa"/>
    </linearGradient>
    <radialGradient id="cloudTop" cx="50%" cy="6%" r="55%">
      <stop offset="0%" stop-color="#0e7490" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#0e7490" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cloudMid" cx="18%" cy="48%" r="45%">
      <stop offset="0%" stop-color="#6d28d9" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="#6d28d9" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cloudBot" cx="82%" cy="84%" r="48%">
      <stop offset="0%" stop-color="#0284c7" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#0284c7" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="flashCyan" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.75"/>
      <stop offset="45%" stop-color="#06b6d4" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#06b6d4" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="flashViolet" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#c084fc" stop-opacity="0.72"/>
      <stop offset="45%" stop-color="#7c3aed" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#7c3aed" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="flashTeal" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#5eead4" stop-opacity="0.7"/>
      <stop offset="45%" stop-color="#14b8a6" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="#14b8a6" stop-opacity="0"/>
    </radialGradient>
    <pattern id="stormGrid" width="36" height="36" patternUnits="userSpaceOnUse">
      <path d="M 36 0 L 0 0 0 36" fill="none" stroke="#1e293b" stroke-width="0.65" opacity="0.45"/>
    </pattern>
    <filter id="boltGlow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="3.2" result="b"/>
      <feMerge>
        <feMergeNode in="b"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <filter id="megaGlow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="11"/>
    </filter>
    <clipPath id="pageClip">
      <rect width="1200" height="1460" rx="20"/>
    </clipPath>
    <clipPath id="langBarClip">
      <rect x="28" y="66" width="${barW}" height="12" rx="6"/>
    </clipPath>
  </defs>

  <g clip-path="url(#pageClip)">
    <!-- ═══ LAYER 0: FULL-PAGE THUNDERSTORM SKY & CIRCUIT GRID ═══ -->
    <rect width="1200" height="1460" fill="url(#stormBg)"/>
    <rect width="1200" height="1460" fill="url(#stormGrid)"/>
    <rect width="1200" height="1460" fill="url(#cloudTop)"/>
    <rect width="1200" height="1460" fill="url(#cloudMid)"/>
    <rect width="1200" height="1460" fill="url(#cloudBot)"/>

    <!-- Synchronized Full-Page Sheet Lightning Illumination -->
    <rect width="1200" height="1460" fill="#bae6fd" opacity="0">
      <animate attributeName="opacity" values="0;0;0.065;0.01;0.05;0;0;0.045;0;0" keyTimes="0;0.04;0.055;0.075;0.095;0.16;0.54;0.56;0.64;1" dur="7.1s" repeatCount="indefinite"/>
    </rect>

    <!-- Continuous Tesla Energy Conduits spanning full height -->
    <g>
      ${buildPlasmaConduit('M 36,36 L 36,1424', '#22d3ee', '4.2s', '0s')}
      ${buildPlasmaConduit('M 1164,1424 L 1164,36', '#a78bfa', '4.8s', '1.4s')}
      ${buildPlasmaConduit('M 56,348 L 1144,348', '#5eead4', '3.6s', '0.4s')}
      ${buildPlasmaConduit('M 1144,612 L 56,612', '#a78bfa', '4.0s', '1.2s')}
      ${buildPlasmaConduit('M 56,1052 L 1144,1052', '#38bdf8', '3.8s', '0.8s')}
    </g>

    <!-- ═══ LAYER 1: FULL-PAGE FRACTAL MEGA-LIGHTNING BOLTS ═══ -->
    ${backgroundLightning}

    <!-- Ambient Electric Sparks -->
    <g>
    ${sparks}
    </g>

    <!-- ═══ LAYER 2: HERO SECTION (y: 42..326) ═══ -->
    <g transform="translate(56, 44)">
      <!-- Left Identity Glass Panel -->
      <rect width="612" height="276" rx="16" fill="#060b16" fill-opacity="0.82" stroke="#22d3ee" stroke-opacity="0.45" stroke-width="1.3"/>
      <path d="M 14 34 L 14 14 L 34 14" fill="none" stroke="#22d3ee" stroke-width="2.2"/>
      <path d="M 598 242 L 598 262 L 578 262" fill="none" stroke="#a78bfa" stroke-width="2.2"/>

      <g transform="translate(28, 28)">
        <rect x="0" y="0" width="336" height="28" rx="14" fill="#0c1c30" stroke="#22d3ee" stroke-opacity="0.55"/>
        <circle cx="16" cy="14" r="4.2" fill="#34d399" filter="url(#boltGlow)">
          <animate attributeName="opacity" values="1;0.2;1" dur="1.6s" repeatCount="indefinite"/>
        </circle>
        <text x="30" y="18.5" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11.5" font-weight="700" fill="#67e8f9">HIGH VOLTAGE // KERNEL · HOOK · AI-AGENT</text>

        <text x="0" y="92" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif" font-size="56" font-weight="900" fill="#22d3ee" opacity="0.35" filter="url(#boltGlow)">晓屿.</text>
        <text x="0" y="92" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif" font-size="56" font-weight="900" fill="#f8fafc">晓屿<tspan fill="url(#neonTitle)">.</tspan></text>
        <text x="154" y="90" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="22" font-weight="700" fill="#64748b">// @ldxm666</text>

        <text x="2" y="128" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="15.5" fill="#e2e8f0">Control the layers beneath the abstraction.</text>
        <text x="2" y="154" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif" font-size="14" fill="#7dd3fc">主攻 C/C++ · Android LSPosed &amp; KernelSU · 逆向工程 · AI Agent MCP</text>

        <g transform="translate(0, 178)" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11.5" font-weight="600">
          <rect x="0" y="0" width="114" height="28" rx="7" fill="#0a1628" stroke="#22d3ee" stroke-opacity="0.45"/>
          <text x="57" y="18" text-anchor="middle" fill="#67e8f9">C / C++ / eBPF</text>

          <rect x="122" y="0" width="128" height="28" rx="7" fill="#0a1628" stroke="#34d399" stroke-opacity="0.45"/>
          <text x="186" y="18" text-anchor="middle" fill="#6ee7b7">LSPosed · KSU</text>

          <rect x="258" y="0" width="136" height="28" rx="7" fill="#0a1628" stroke="#a78bfa" stroke-opacity="0.45"/>
          <text x="326" y="18" text-anchor="middle" fill="#c4b5fd">IDA · Frida · RE</text>

          <rect x="402" y="0" width="146" height="28" rx="7" fill="#0a1628" stroke="#fbbf24" stroke-opacity="0.45"/>
          <text x="475" y="18" text-anchor="middle" fill="#fde68a">MCP · ToolGate</text>
        </g>
      </g>

      <!-- Right Live Terminal HUD -->
      <g transform="translate(636, 0)">
        <rect width="452" height="276" rx="16" fill="#050912" fill-opacity="0.9" stroke="#a78bfa" stroke-opacity="0.45" stroke-width="1.3"/>
        <rect width="452" height="34" rx="16" fill="#0c1324"/>
        <rect y="20" width="452" height="14" fill="#0c1324"/>
        <circle cx="20" cy="17" r="4.6" fill="#fb7185"/>
        <circle cx="36" cy="17" r="4.6" fill="#fbbf24"/>
        <circle cx="52" cy="17" r="4.6" fill="#34d399"/>
        <text x="74" y="21" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11.5" fill="#64748b">root@ldxm666-storm ~ neofetch</text>

        <g transform="translate(22, 62)" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="12.5">
          <text x="0" y="0" fill="#34d399">$ <tspan fill="#f8fafc">whoami --voltage=max</tspan></text>
          <text x="0" y="30" fill="#22d3ee">HANDLE  <tspan fill="#475569">::</tspan> <tspan fill="#f8fafc">晓屿. (@ldxm666)</tspan></text>
          <text x="0" y="54" fill="#22d3ee">KERNEL  <tspan fill="#475569">::</tspan> <tspan fill="#cbd5e1">Android GKI2 · KernelSU · eBPF</tspan></text>
          <text x="0" y="78" fill="#22d3ee">STACK   <tspan fill="#475569">::</tspan> <tspan fill="#cbd5e1">C/C++ · Kotlin · Java · Py · JS</tspan></text>
          <text x="0" y="102" fill="#22d3ee">RE / AI <tspan fill="#475569">::</tspan> <tspan fill="#cbd5e1">IDA · Ghidra · Frida · MCP Gate</tspan></text>
          <text x="0" y="126" fill="#22d3ee">STARS   <tspan fill="#475569">::</tspan> <tspan fill="#fde68a">${fmt(totalStars)} ★ (${fmt(publicRepos)} repos · ${fmt(followers)} followers)</tspan></text>
          <text x="0" y="150" fill="#22d3ee">LATEST  <tspan fill="#475569">::</tspan> <tspan fill="#5eead4">mcp-tool-gate v1.0.0 (-99.1% tok)</tspan></text>
          <text x="0" y="184" fill="#34d399">$ <tspan fill="#94a3b8">ready_to_strike</tspan></text>
          <rect x="134" y="172" width="8" height="15" fill="#22d3ee" filter="url(#boltGlow)">
            <animate attributeName="opacity" values="1;0;1" dur="0.95s" repeatCount="indefinite"/>
          </rect>
        </g>
      </g>
    </g>

    <!-- ═══ LAYER 3: TECH ARSENAL 4-PILLAR MATRIX (y: 374..588) ═══ -->
    <g transform="translate(56, 376)">
      <rect x="-8" y="0" width="320" height="26" rx="7" fill="#03060f" fill-opacity="0.78" stroke="#1e293b" stroke-opacity="0.7"/>
      <text x="4" y="17.5" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="13" font-weight="700" fill="#5eead4">&gt; ls -la ~/arsenal  <tspan fill="#94a3b8">// 核心技术矩阵</tspan></text>

      <!-- Pillar 1 -->
      <g transform="translate(0, 34)">
        <rect width="260" height="174" rx="14" fill="#060b16" fill-opacity="0.90" stroke="#22d3ee" stroke-opacity="0.45" stroke-width="1.2"/>
        <rect width="260" height="3" rx="1.5" fill="#22d3ee" filter="url(#boltGlow)"/>
        <text x="18" y="30" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11" font-weight="700" fill="#22d3ee">01 // SYSTEMS &amp; KERNEL</text>
        <text x="18" y="52" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif" font-size="14.5" font-weight="700" fill="#f8fafc">底层系统与内核开发</text>
        <g transform="translate(18, 76)" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11.5" fill="#cbd5e1">
          <text y="12">▸ C / C++20 · Win32 UI</text>
          <text y="34">▸ Linux eBPF · Net Hide</text>
          <text y="56">▸ GKI2 · KernelSU / SUSFS</text>
          <text y="78">▸ Inline Hook · Patching</text>
        </g>
      </g>

      <!-- Pillar 2 -->
      <g transform="translate(276, 34)">
        <rect width="260" height="174" rx="14" fill="#060b16" fill-opacity="0.90" stroke="#34d399" stroke-opacity="0.45" stroke-width="1.2"/>
        <rect width="260" height="3" rx="1.5" fill="#34d399" filter="url(#boltGlow)"/>
        <text x="18" y="30" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11" font-weight="700" fill="#34d399">02 // ANDROID &amp; LSPOSED</text>
        <text x="18" y="52" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif" font-size="14.5" font-weight="700" fill="#f8fafc">LSPosed 模块与生态</text>
        <g transform="translate(18, 76)" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11.5" fill="#cbd5e1">
          <text y="12">▸ libxposed API 102</text>
          <text y="34">▸ Kotlin · Java · DEX</text>
          <text y="56">▸ DexKit · DexSQL · JADX</text>
          <text y="78">▸ Root UI Tree &amp; RPC</text>
        </g>
      </g>

      <!-- Pillar 3 -->
      <g transform="translate(552, 34)">
        <rect width="260" height="174" rx="14" fill="#060b16" fill-opacity="0.90" stroke="#a78bfa" stroke-opacity="0.45" stroke-width="1.2"/>
        <rect width="260" height="3" rx="1.5" fill="#a78bfa" filter="url(#boltGlow)"/>
        <text x="18" y="30" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11" font-weight="700" fill="#a78bfa">03 // REVERSE ENGINEERING</text>
        <text x="18" y="52" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif" font-size="14.5" font-weight="700" fill="#f8fafc">逆向分析与动态插桩</text>
        <g transform="translate(18, 76)" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11.5" fill="#cbd5e1">
          <text y="12">▸ IDA Pro · Ghidra · REA</text>
          <text y="34">▸ Frida · x64dbg · CE</text>
          <text y="56">▸ PE / ELF / Native SO</text>
          <text y="78">▸ Web JS · Electron · CDP</text>
        </g>
      </g>

      <!-- Pillar 4 -->
      <g transform="translate(828, 34)">
        <rect width="260" height="174" rx="14" fill="#060b16" fill-opacity="0.90" stroke="#fbbf24" stroke-opacity="0.45" stroke-width="1.2"/>
        <rect width="260" height="3" rx="1.5" fill="#fbbf24" filter="url(#boltGlow)"/>
        <text x="18" y="30" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11" font-weight="700" fill="#fbbf24">04 // AI AGENTS &amp; MCP</text>
        <text x="18" y="52" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif" font-size="14.5" font-weight="700" fill="#f8fafc">AI 智能体与工具链工程</text>
        <g transform="translate(18, 76)" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11.5" fill="#cbd5e1">
          <text y="12">▸ MCP Protocol Gateways</text>
          <text y="34">▸ Dynamic Tool Routing</text>
          <text y="56">▸ DSH · Codex · Antigravity</text>
          <text y="78">▸ Node.js ESM · Python</text>
        </g>
      </g>
    </g>

    <!-- ═══ LAYER 4: FEATURED REPOSITORIES (y: 636..1026) ═══ -->
    <rect x="48" y="634" width="464" height="26" rx="7" fill="#03060f" fill-opacity="0.78" stroke="#1e293b" stroke-opacity="0.7"/>
    <text x="60" y="651.5" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="13" font-weight="700" fill="#a78bfa">&gt; cat ~/featured_repos.md  <tspan fill="#94a3b8">// 代表开源项目（底部一键直达）</tspan></text>
    ${featuredXml}

    <!-- ═══ LAYER 5: LIVE GITHUB TELEMETRY & TOP LANGUAGES (y: 1082..1346) ═══ -->
    <rect x="48" y="1080" width="410" height="26" rx="7" fill="#03060f" fill-opacity="0.78" stroke="#1e293b" stroke-opacity="0.7"/>
    <text x="60" y="1097.5" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="13" font-weight="700" fill="#38bdf8">&gt; telemetry --github --live  <tspan fill="#94a3b8">// 开源数据与语言分布</tspan></text>

    <!-- Left Telemetry Stats Card -->
    <g transform="translate(56, 1114)">
      <rect width="532" height="222" rx="14" fill="#060b16" fill-opacity="0.91" stroke="#22d3ee" stroke-opacity="0.48" stroke-width="1.2"/>
      <text x="26" y="36" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="16.5" font-weight="700" fill="#22d3ee">${esc(user.name || USERNAME)}'s GitHub Stats</text>
      <line x1="26" y1="50" x2="506" y2="50" stroke="#18253d" stroke-width="1"/>

      <g transform="translate(26, 82)" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="14">
        <g transform="translate(0, 0)">
          <circle cx="6" cy="-4" r="4" fill="#fbbf24"/>
          <text x="20" y="0" fill="#cbd5e1">Total Stars Earned</text>
          <text x="328" y="0" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-weight="800" fill="#fde68a">${fmt(totalStars)}</text>
        </g>
        <g transform="translate(0, 32)">
          <circle cx="6" cy="-4" r="4" fill="#34d399"/>
          <text x="20" y="0" fill="#cbd5e1">Contributions (1Y)</text>
          <text x="328" y="0" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-weight="800" fill="#f8fafc">${fmt(yearlyContribs)}</text>
        </g>
        <g transform="translate(0, 64)">
          <circle cx="6" cy="-4" r="4" fill="#22d3ee"/>
          <text x="20" y="0" fill="#cbd5e1">Total Forks</text>
          <text x="328" y="0" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-weight="800" fill="#f8fafc">${fmt(totalForks)}</text>
        </g>
        <g transform="translate(0, 96)">
          <circle cx="6" cy="-4" r="4" fill="#a78bfa"/>
          <text x="20" y="0" fill="#cbd5e1">Public Repos / Followers</text>
          <text x="328" y="0" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-weight="800" fill="#f8fafc">${fmt(publicRepos)} / ${fmt(followers)}</text>
        </g>
      </g>

      <!-- Glowing Rank Ring -->
      <g transform="translate(442, 134)">
        <circle cx="0" cy="0" r="44" fill="none" stroke="#162238" stroke-width="7"/>
        <circle cx="0" cy="0" r="44" fill="none" stroke="url(#ringGrad)" stroke-width="7" stroke-linecap="round"
                stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOffset}" transform="rotate(-90)" filter="url(#boltGlow)"/>
        <text x="0" y="7" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="25" font-weight="900" fill="#f8fafc">${esc(rank.grade)}</text>
        <text x="0" y="25" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10" fill="#67e8f9">RANK</text>
      </g>
    </g>

    <!-- Right Top Languages Card -->
    <g transform="translate(612, 1114)">
      <rect width="532" height="222" rx="14" fill="#060b16" fill-opacity="0.91" stroke="#a78bfa" stroke-opacity="0.48" stroke-width="1.2"/>
      <text x="28" y="36" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="16.5" font-weight="700" fill="#a78bfa">Most Used Languages</text>
      <line x1="28" y1="50" x2="504" y2="50" stroke="#18253d" stroke-width="1"/>
      <g clip-path="url(#langBarClip)">
      ${langBars}
      </g>
      ${langLegend}
    </g>

    <!-- ═══ LAYER 6: FOOTER SIGNATURE (y: 1372..1440) ═══ -->
    <text x="600" y="1426" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="12.5" fill="#94a3b8">
      ⚡ EOF // <tspan fill="#67e8f9">Control the layers beneath the abstraction.</tspan> — 晓屿. (@ldxm666) ⚡
    </text>

    <!-- ═══ LAYER 7: FOREGROUND PERIMETER ELECTRIC ARCS ═══ -->
    ${foregroundArcs}
  </g>

  <!-- Outer Electric Chassis Border -->
  <rect x="1" y="1" width="1198" height="1458" rx="19" fill="none" stroke="url(#neonTitle)" stroke-opacity="0.5" stroke-width="1.6"/>
</svg>
`;
}

async function main() {
  const token = getToken();
  const user = await fetchUserData(token);
  const assetsDir = path.join(ROOT, 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });
  const svg = buildFullPageStormSvg(user);
  fs.writeFileSync(path.join(assetsDir, 'storm-profile.svg'), svg, 'utf8');
  console.log(`Generated assets/storm-profile.svg (${svg.length} bytes) successfully.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
