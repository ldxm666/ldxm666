#!/usr/bin/env node
/**
 * Minimalist Obsidian × Precision Kinetic Motion Profile Generator for 晓屿. (@ldxm666).
 *
 * Design language: Linear / Apple Pro / Vercel dark-mode restraint.
 * - Palette: Matte Obsidian (#09090b), Elevated Charcoal (#111114), Hairline Zinc (#27272a),
 *            Platinum (#fafafa), Titanium (#a1a1aa), Whisper Ice-Silver Sheen.
 * - Full-page motion (100% native GitHub SVG SMIL):
 *     1) Slow orbital obsidian/silver aurora light mist drifting across the full canvas
 *     2) Traveling specular border beams orbiting every bento card perimeter
 *     3) Precision watch-grade concentric rotating telemetry gyroscope & rank dial
 *     4) Smooth harmonic audio/signal equalizer waveform
 *     5) Diagonal liquid-silver sheen sweep across headline & language bar
 *     6) Quiet high-precision micro-arc photon pulses gliding along architectural hairlines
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
      'User-Agent': 'ldxm666-minimal-kinetic-profile',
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

/**
 * Generates an orbiting Linear-style specular rim light around a rounded rectangle.
 */
function specularBorderBeam(w, h, rx, dur, begin, beamLen = 110) {
  const perim = Math.round(2 * (w + h) - (8 - 2 * Math.PI) * rx);
  const gap = Math.max(200, perim - beamLen);
  return `
      <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${rx}" fill="none" stroke="url(#beamSilver)" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="${beamLen} ${gap}" opacity="0.92" filter="url(#softGlow)">
        <animate attributeName="stroke-dashoffset" values="${perim};0" dur="${dur}" begin="${begin}" repeatCount="indefinite"/>
      </rect>`;
}

/**
 * Generates subtle animated waveform bars (travelling harmonic sine wave from frame 0).
 */
function buildWaveform(x0, y0, count, barW, gap, maxH) {
  const bars = [];
  for (let i = 0; i < count; i++) {
    const x = x0 + i * (barW + gap);
    const phase = i * 0.55;
    const h0 = Math.round(6 + (maxH - 6) * (0.5 + 0.45 * Math.sin(phase)));
    const h1 = Math.round(6 + (maxH - 6) * (0.5 + 0.45 * Math.sin(phase + Math.PI * 0.66)));
    const h2 = Math.round(6 + (maxH - 6) * (0.5 + 0.45 * Math.sin(phase + Math.PI * 1.33)));
    const dur = (2.1 + (i % 4) * 0.25).toFixed(2) + 's';
    const beg = (-i * 0.14).toFixed(2) + 's';
    const hVals = `${h0};${h1};${h2};${h0}`;
    const yVals = `${(y0 + (maxH - h0) / 2).toFixed(1)};${(y0 + (maxH - h1) / 2).toFixed(1)};${(y0 + (maxH - h2) / 2).toFixed(1)};${(y0 + (maxH - h0) / 2).toFixed(1)}`;
    bars.push(`
      <rect x="${x}" y="${(y0 + (maxH - h0) / 2).toFixed(1)}" width="${barW}" height="${h0}" rx="${barW / 2}" fill="#e4e4e7" opacity="${(0.35 + 0.45 * (h0 / maxH)).toFixed(2)}">
        <animate attributeName="height" values="${hVals}" dur="${dur}" begin="${beg}" repeatCount="indefinite"/>
        <animate attributeName="y" values="${yVals}" dur="${dur}" begin="${beg}" repeatCount="indefinite"/>
      </rect>`);
  }
  return bars.join('');
}

/**
 * Generates precision radial watch ticks for the orbital gyroscope.
 */
function buildDialTicks(cx, cy, rOuter, count) {
  const ticks = [];
  for (let i = 0; i < count; i++) {
    const deg = (i * 360) / count;
    const isMajor = i % 6 === 0;
    const len = isMajor ? 7 : 3.5;
    const rad = (deg * Math.PI) / 180;
    const x1 = (cx + Math.cos(rad) * (rOuter - len)).toFixed(1);
    const y1 = (cy + Math.sin(rad) * (rOuter - len)).toFixed(1);
    const x2 = (cx + Math.cos(rad) * rOuter).toFixed(1);
    const y2 = (cy + Math.sin(rad) * rOuter).toFixed(1);
    ticks.push(
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${isMajor ? '#a1a1aa' : '#3f3f46'}" stroke-width="${isMajor ? 1.2 : 0.9}"/>`,
    );
  }
  return ticks.join('\n        ');
}

function buildMinimalKineticSvg(user) {
  const repos = user.repositories.nodes || [];
  const repoMap = new Map(repos.map((r) => [r.name, r]));
  const totalStars = repos.reduce((s, r) => s + (r.stargazerCount || 0), 0);
  const totalForks = repos.reduce((s, r) => s + (r.forkCount || 0), 0);
  const publicRepos = user.repositories.totalCount || repos.length;
  const followers = user.followers?.totalCount || 0;
  const cc = user.contributionsCollection || {};
  const yearlyContribs = cc.contributionCalendar?.totalContributions || cc.totalCommitContributions || 0;
  const rank = computeRank(totalStars, yearlyContribs, followers, publicRepos);

  // Language bytes (exclude profile repo itself)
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
  const langGrand = Math.max(1, topLangs.reduce((s, l) => s + l.size, 0));

  // Desaturated architectural metallic tones for top languages (keeps monochrome luxury feel!)
  const luxurySwatches = ['#f4f4f5', '#a1a1aa', '#93c5fd', '#71717a', '#64748b', '#3f3f46'];

  const starsOf = (name) => repoMap.get(name)?.stargazerCount ?? 0;

  const pillars = [
    { num: '01', en: 'SYSTEMS & KERNEL', zh: '底层系统与内核', items: ['C / C++20 · Win32 Native', 'Linux eBPF · KernelSU', 'Android GKI2 · SUSFS'] },
    { num: '02', en: 'ANDROID & HOOK', zh: 'LSPosed 生态模块', items: ['libxposed API 102', 'Kotlin · Java · Smali', 'DexKit · DexSQL · JADX'] },
    { num: '03', en: 'REVERSE ANALYSIS', zh: '逆向与动态插桩', items: ['IDA Pro · Ghidra · REA', 'Frida · x64dbg · CE', 'ELF / PE / Native SO'] },
    { num: '04', en: 'AI AGENT & MCP', zh: '智能体基础设施', items: ['MCP Dynamic Routing', 'Context Compression', 'Node.js · Python · Harness'] },
  ];

  const pillarsXml = pillars
    .map((p, idx) => {
      const x = 48 + idx * 280;
      const dur = (7.2 + idx * 1.1).toFixed(1) + 's';
      const beg = (-idx * 1.8).toFixed(1) + 's';
      return `
    <g transform="translate(${x}, 362)">
      <rect width="264" height="172" rx="16" fill="url(#cardGrad)" stroke="#27272a" stroke-width="1"/>
      <line x1="20" y1="0.75" x2="244" y2="0.75" stroke="#ffffff" stroke-opacity="0.14" stroke-width="1"/>
      ${specularBorderBeam(264, 172, 16, dur, beg, 84)}
      <text x="22" y="34" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10.5" font-weight="600" fill="#71717a" letter-spacing="1.2">${p.num} · ${esc(p.en)}</text>
      <text x="22" y="59" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif" font-size="15.5" font-weight="600" fill="#fafafa">${esc(p.zh)}</text>
      <line x1="22" y1="74" x2="242" y2="74" stroke="#27272a" stroke-width="1"/>
      <g transform="translate(22, 98)" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11.5" fill="#a1a1aa">
        <text y="0">${esc(p.items[0])}</text>
        <text y="24">${esc(p.items[1])}</text>
        <text y="48">${esc(p.items[2])}</text>
      </g>
    </g>`;
    })
    .join('');

  const featured = [
    {
      name: 'MapAdKiller',
      badge: 'Kotlin · LSPosed',
      stars: starsOf('MapAdKiller'),
      desc: '高德 / 百度 / 腾讯地图去广告与 UI 深度定制模块（libxposed API 102）',
    },
    {
      name: 'mcp-tool-gate',
      badge: 'Node.js · v1.0.0',
      stars: starsOf('mcp-tool-gate'),
      desc: '通用跨 Agent 动态 MCP 工具路由网关 · 按需开启，节省 99.1% 上下文 Token',
    },
    {
      name: 'android-root-mcp',
      badge: 'Python · MCP',
      stars: starsOf('android-root-mcp'),
      desc: 'Root 安卓真机语义控件树与常驻原生输入守护 MCP 服务器，零 OCR',
    },
    {
      name: 'TeleVip-Desktop',
      badge: 'C++ · Win32',
      stars: starsOf('TeleVip-Desktop'),
      desc: 'Telegram Windows 原生高性能增强工具 · C++ 桌面端源码与动效界面',
    },
    {
      name: 'CellularPro-Unlocker',
      badge: 'Java · KernelSU',
      stars: starsOf('CellularPro-Unlocker'),
      desc: 'CellularPro 会员解锁模块 · KernelSU / Magisk 与 LSPosed 入口补全',
    },
    {
      name: 'Scene-Port-Hider-by-eBPF',
      badge: 'C · eBPF',
      stars: starsOf('Scene-Port-Hider-by-eBPF'),
      desc: '内核态 eBPF 隐藏 Scene 运行时端口 · 及 DSH / Antigravity 模型插件',
    },
  ];

  const featuredXml = featured
    .map((repo, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 48 + col * 560;
      const y = 594 + row * 116;
      const dur = (8.5 + idx * 0.9).toFixed(1) + 's';
      const beg = (-idx * 1.5).toFixed(1) + 's';
      const starText = repo.stars > 0 ? `★ ${fmt(repo.stars)}` : 'NEW';
      return `
    <g transform="translate(${x}, ${y})">
      <rect width="544" height="100" rx="15" fill="url(#cardGrad)" stroke="#27272a" stroke-width="1"/>
      <line x1="20" y1="0.75" x2="524" y2="0.75" stroke="#ffffff" stroke-opacity="0.12" stroke-width="1"/>
      ${specularBorderBeam(544, 100, 15, dur, beg, 108)}
      <text x="24" y="34" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="15.5" font-weight="700" fill="#fafafa">${esc(repo.name)}</text>
      <rect x="444" y="16" width="76" height="24" rx="12" fill="#18181b" stroke="#27272a"/>
      <text x="482" y="32" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11.5" font-weight="600" fill="#e4e4e7">${esc(starText)}</text>
      <text x="24" y="61" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif" font-size="12.5" fill="#a1a1aa">${esc(repo.desc)}</text>
      <text x="24" y="84" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11" fill="#71717a">${esc(repo.badge)}</text>
    </g>`;
    })
    .join('');

  // Telemetry ring math
  const circ = 2 * Math.PI * 46;
  const dashOffset = (circ * (1 - rank.pct / 100)).toFixed(1);

  // Language bar segments
  const barW = 488;
  let curX = 28;
  const langBars = topLangs
    .map((l, idx) => {
      const pct = (l.size / langGrand) * 100;
      const w = idx === topLangs.length - 1 ? Math.max(3, 28 + barW - curX) : Math.max(4, (pct / 100) * barW);
      const col = luxurySwatches[idx % luxurySwatches.length];
      const seg = `<rect x="${curX.toFixed(1)}" y="66" width="${w.toFixed(1)}" height="8" fill="${col}"/>`;
      curX += w;
      return seg;
    })
    .join('\n      ');

  const langLegend = topLangs
    .map((l, idx) => {
      const colIdx = idx % 2;
      const rowIdx = Math.floor(idx / 2);
      const lx = 28 + colIdx * 252;
      const ly = 108 + rowIdx * 32;
      const pct = ((l.size / langGrand) * 100).toFixed(1);
      const dotCol = luxurySwatches[idx % luxurySwatches.length];
      return `
      <g transform="translate(${lx}, ${ly})">
        <circle cx="4" cy="-4" r="3.8" fill="${dotCol}"/>
        <text x="16" y="0" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="13" fill="#e4e4e7">${esc(l.name)}</text>
        <text x="228" y="0" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="12" fill="#71717a">${pct}%</text>
      </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1290" width="1200" height="1290" role="img" aria-label="晓屿. (@ldxm666) — Minimalist Kinetic Profile">
  <defs>
    <!-- Architectural Matte Obsidian Surface -->
    <linearGradient id="canvasBg" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="#09090b"/>
      <stop offset="50%" stop-color="#0b0b0e"/>
      <stop offset="100%" stop-color="#08080a"/>
    </linearGradient>

    <linearGradient id="cardGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#141418" stop-opacity="0.92"/>
      <stop offset="100%" stop-color="#0e0e11" stop-opacity="0.96"/>
    </linearGradient>

    <!-- Traveling Molten-Silver Specular Rim Beam -->
    <linearGradient id="beamSilver" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="45%" stop-color="#e4e4e7" stop-opacity="0.85"/>
      <stop offset="55%" stop-color="#ffffff" stop-opacity="1"/>
      <stop offset="100%" stop-color="#93c5fd" stop-opacity="0"/>
    </linearGradient>

    <!-- Liquid Platinum Headline Shimmer -->
    <linearGradient id="titleSheen" x1="-100%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#d4d4d8"/>
      <stop offset="42%" stop-color="#fafafa"/>
      <stop offset="50%" stop-color="#ffffff"/>
      <stop offset="58%" stop-color="#cbd5e1"/>
      <stop offset="100%" stop-color="#d4d4d8"/>
      <animate attributeName="x1" values="-120%;120%" dur="5.8s" repeatCount="indefinite"/>
      <animate attributeName="x2" values="0%;240%" dur="5.8s" repeatCount="indefinite"/>
    </linearGradient>

    <!-- Subtle Ice-Silver Progress Ring Gradient -->
    <linearGradient id="ringPlatinum" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="55%" stop-color="#cbd5e1"/>
      <stop offset="100%" stop-color="#71717a"/>
    </linearGradient>

    <!-- Drifting Silk Ambient Aurora Orbs (Apple Pro style) -->
    <radialGradient id="orbLight" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.065"/>
      <stop offset="50%" stop-color="#cbd5e1" stop-opacity="0.025"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="orbIce" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#93c5fd" stop-opacity="0.075"/>
      <stop offset="55%" stop-color="#60a5fa" stop-opacity="0.02"/>
      <stop offset="100%" stop-color="#60a5fa" stop-opacity="0"/>
    </radialGradient>

    <!-- Horizontal Glass Sheen Sweep -->
    <linearGradient id="barSheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>

    <!-- Architectural Micro-Dot Grid -->
    <pattern id="dotGrid" width="28" height="28" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r="0.85" fill="#27272a" opacity="0.65"/>
    </pattern>

    <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="2.2" result="b"/>
      <feMerge>
        <feMergeNode in="b"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>

    <clipPath id="outerClip">
      <rect width="1200" height="1290" rx="22"/>
    </clipPath>
    <clipPath id="langClip">
      <rect x="28" y="66" width="${barW}" height="8" rx="4"/>
    </clipPath>
  </defs>

  <g clip-path="url(#outerClip)">
    <!-- ═══ LAYER 0: OBSIDIAN CANVAS + SUBTLE DOT MATRIX + DRIFTING SILK AURORA ═══ -->
    <rect width="1200" height="1290" fill="url(#canvasBg)"/>
    <rect width="1200" height="1290" fill="url(#dotGrid)"/>

    <!-- Drifting Aurora Orb 1 (Upper-Left -> Center-Right) -->
    <circle cx="280" cy="220" r="460" fill="url(#orbLight)">
      <animate attributeName="cx" values="240;880;420;240" dur="22s" repeatCount="indefinite"/>
      <animate attributeName="cy" values="180;340;580;180" dur="22s" repeatCount="indefinite"/>
    </circle>

    <!-- Drifting Aurora Orb 2 (Lower-Right -> Mid-Left) -->
    <circle cx="940" cy="960" r="500" fill="url(#orbIce)">
      <animate attributeName="cx" values="960;300;780;960" dur="26s" repeatCount="indefinite"/>
      <animate attributeName="cy" values="1020;760;440;1020" dur="26s" repeatCount="indefinite"/>
    </circle>

    <!-- Ultra-clean Full-Page Architectural Hairline Rails with Gliding Silver Photons -->
    <g>
      <line x1="24" y1="24" x2="24" y2="1266" stroke="#27272a" stroke-opacity="0.55" stroke-width="1"/>
      <line x1="24" y1="24" x2="24" y2="1266" stroke="#e4e4e7" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="90 1160" opacity="0.7" filter="url(#softGlow)">
        <animate attributeName="stroke-dashoffset" values="1250;0" dur="5.6s" repeatCount="indefinite"/>
      </line>

      <line x1="1176" y1="24" x2="1176" y2="1266" stroke="#27272a" stroke-opacity="0.55" stroke-width="1"/>
      <line x1="1176" y1="24" x2="1176" y2="1266" stroke="#93c5fd" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="90 1160" opacity="0.65" filter="url(#softGlow)">
        <animate attributeName="stroke-dashoffset" values="0;1250" dur="6.4s" repeatCount="indefinite"/>
      </line>

      <!-- Subtle Section Spine Photon 1 -->
      <line x1="48" y1="336" x2="1152" y2="336" stroke="#27272a" stroke-opacity="0.7" stroke-width="1"/>
      <line x1="48" y1="336" x2="1152" y2="336" stroke="#f4f4f5" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="76 1040" opacity="0.75">
        <animate attributeName="stroke-dashoffset" values="1116;0" dur="4.8s" repeatCount="indefinite"/>
      </line>

      <!-- Subtle Section Spine Photon 2 -->
      <line x1="48" y1="564" x2="1152" y2="564" stroke="#27272a" stroke-opacity="0.7" stroke-width="1"/>
      <line x1="48" y1="564" x2="1152" y2="564" stroke="#93c5fd" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="76 1040" opacity="0.7">
        <animate attributeName="stroke-dashoffset" values="0;1116" dur="5.4s" begin="1.1s" repeatCount="indefinite"/>
      </line>

      <!-- Subtle Section Spine Photon 3 -->
      <line x1="48" y1="964" x2="1152" y2="964" stroke="#27272a" stroke-opacity="0.7" stroke-width="1"/>
      <line x1="48" y1="964" x2="1152" y2="964" stroke="#f4f4f5" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="76 1040" opacity="0.75">
        <animate attributeName="stroke-dashoffset" values="1116;0" dur="5.1s" begin="0.6s" repeatCount="indefinite"/>
      </line>
    </g>

    <!-- ═══ LAYER 1: HERO BENTO (y: 44..310) ═══ -->
    <g transform="translate(48, 44)">
      <!-- Left Hero Card -->
      <rect width="676" height="266" rx="18" fill="url(#cardGrad)" stroke="#27272a" stroke-width="1"/>
      <line x1="24" y1="0.75" x2="652" y2="0.75" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1"/>
      ${specularBorderBeam(676, 266, 18, '8.8s', '0s', 135)}

      <g transform="translate(34, 30)">
        <!-- Quiet Status Pill -->
        <rect x="0" y="0" width="276" height="26" rx="13" fill="#18181b" stroke="#27272a"/>
        <circle cx="14" cy="13" r="3.5" fill="#10b981">
          <animate attributeName="opacity" values="1;0.3;1" dur="2.4s" repeatCount="indefinite"/>
        </circle>
        <circle cx="14" cy="13" r="6.5" fill="none" stroke="#10b981" stroke-width="1" opacity="0.4">
          <animate attributeName="r" values="3.5;8.5;3.5" dur="2.4s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values="0.6;0;0.6" dur="2.4s" repeatCount="indefinite"/>
        </circle>
        <text x="27" y="17" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11" font-weight="500" fill="#a1a1aa">SYSTEMS · KERNEL · AI AGENT TOOLING</text>

        <!-- Monumental Minimalist Title with Animated Platinum Sheen -->
        <text x="0" y="96" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif" font-size="56" font-weight="800" fill="url(#titleSheen)" letter-spacing="-0.5">晓屿.</text>
        <text x="150" y="94" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="20" font-weight="500" fill="#52525b">@ldxm666</text>

        <!-- Clean Bilingual Bio -->
        <text x="2" y="132" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="15.5" font-weight="400" fill="#e4e4e7">Control the layers beneath the abstraction.</text>
        <text x="2" y="157" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif" font-size="13.5" fill="#71717a">主攻 C/C++ 与 Android LSPosed / 内核开发 · 逆向工程 · 通用 MCP 工具链</text>

        <!-- Monochrome Tag Row -->
        <g transform="translate(0, 182)" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11" fill="#a1a1aa">
          <rect x="0" y="0" width="82" height="26" rx="7" fill="#18181b" stroke="#27272a"/>
          <text x="41" y="17" text-anchor="middle">C / C++</text>

          <rect x="90" y="0" width="70" height="26" rx="7" fill="#18181b" stroke="#27272a"/>
          <text x="125" y="17" text-anchor="middle">eBPF</text>

          <rect x="168" y="0" width="94" height="26" rx="7" fill="#18181b" stroke="#27272a"/>
          <text x="215" y="17" text-anchor="middle">LSPosed</text>

          <rect x="270" y="0" width="98" height="26" rx="7" fill="#18181b" stroke="#27272a"/>
          <text x="319" y="17" text-anchor="middle">KernelSU</text>

          <rect x="376" y="0" width="112" height="26" rx="7" fill="#18181b" stroke="#27272a"/>
          <text x="432" y="17" text-anchor="middle" fill="#e4e4e7">MCP ToolGate</text>
        </g>
      </g>

      <!-- Right Kinetic Telemetry Gyroscope Card -->
      <g transform="translate(692, 0)">
        <rect width="412" height="266" rx="18" fill="url(#cardGrad)" stroke="#27272a" stroke-width="1"/>
        <line x1="20" y1="0.75" x2="392" y2="0.75" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1"/>
        ${specularBorderBeam(412, 266, 18, '9.6s', '2.1s', 110)}

        <text x="24" y="30" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10.5" fill="#71717a" letter-spacing="1.4">KINETIC TELEMETRY</text>
        <text x="388" y="30" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10.5" fill="#52525b">LIVE</text>

        <!-- Precision Rotating Concentric Orbital Gyroscope -->
        <g transform="translate(116, 134)">
          <circle cx="0" cy="0" r="76" fill="none" stroke="#1f1f23" stroke-width="1"/>
          <g>
            ${buildDialTicks(0, 0, 74, 36)}
            <animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0" dur="36s" repeatCount="indefinite"/>
          </g>
          <circle cx="0" cy="0" r="58" fill="none" stroke="#3f3f46" stroke-width="1.2" stroke-dasharray="24 14">
            <animateTransform attributeName="transform" type="rotate" from="360 0 0" to="0 0 0" dur="22s" repeatCount="indefinite"/>
          </circle>
          <circle cx="0" cy="0" r="46" fill="none" stroke="url(#ringPlatinum)" stroke-width="2" stroke-dasharray="88 210" stroke-linecap="round" filter="url(#softGlow)">
            <animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0" dur="7.5s" repeatCount="indefinite"/>
          </circle>
          <!-- Subtle Rotating Radar Sector Wedge -->
          <path d="M 0,0 L 0,-56 A 56,56 0 0,1 48,-28 Z" fill="url(#ringPlatinum)" opacity="0.10">
            <animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0" dur="7.5s" repeatCount="indefinite"/>
          </path>
          <!-- Orbiting Micro-Satellite Photon -->
          <g>
            <circle cx="0" cy="-58" r="2.8" fill="#ffffff" filter="url(#softGlow)"/>
            <animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0" dur="7.5s" repeatCount="indefinite"/>
          </g>
          <text x="0" y="5" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="18" font-weight="700" fill="#fafafa" letter-spacing="1">0x666</text>
          <text x="0" y="22" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" fill="#71717a" letter-spacing="1.6">CORE</text>
        </g>

        <!-- Right-side Minimal Numeric Stack + Harmonic Waveform -->
        <g transform="translate(226, 68)" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace">
          <text x="0" y="10" font-size="10" fill="#71717a" letter-spacing="1">STARS EARNED</text>
          <text x="0" y="34" font-size="22" font-weight="700" fill="#fafafa">${fmt(totalStars)}</text>

          <text x="0" y="66" font-size="10" fill="#71717a" letter-spacing="1">REPOS / FOLLOWERS</text>
          <text x="0" y="88" font-size="16" font-weight="600" fill="#d4d4d8">${fmt(publicRepos)} <tspan fill="#52525b">/</tspan> ${fmt(followers)}</text>

          <text x="0" y="118" font-size="10" fill="#71717a" letter-spacing="1">SIGNAL</text>
          ${buildWaveform(0, 128, 18, 3.5, 4.8, 34)}
        </g>
      </g>
    </g>

    <!-- ═══ LAYER 2: 4-PILLAR ARCHITECTURAL MATRIX (y: 362..534) ═══ -->
    ${pillarsXml}

    <!-- ═══ LAYER 3: SELECTED WORKS (y: 594..926) ═══ -->
    <text x="48" y="584" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11" font-weight="600" fill="#71717a" letter-spacing="1.6">SELECTED WORKS  //  代表开源项目</text>
    ${featuredXml}

    <!-- ═══ LAYER 4: TELEMETRY & LANGUAGES (y: 992..1206) ═══ -->
    <text x="48" y="984" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11" font-weight="600" fill="#71717a" letter-spacing="1.6">TELEMETRY  //  开源指标与语言分布</text>

    <!-- Left Telemetry Card -->
    <g transform="translate(48, 998)">
      <rect width="544" height="206" rx="16" fill="url(#cardGrad)" stroke="#27272a" stroke-width="1"/>
      <line x1="20" y1="0.75" x2="524" y2="0.75" stroke="#ffffff" stroke-opacity="0.14" stroke-width="1"/>
      ${specularBorderBeam(544, 206, 16, '10.2s', '0.5s', 120)}

      <text x="28" y="36" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="15" font-weight="600" fill="#fafafa">GitHub Overview</text>
      <line x1="28" y1="50" x2="516" y2="50" stroke="#27272a" stroke-width="1"/>

      <g transform="translate(28, 82)" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="13.5">
        <g transform="translate(0, 0)">
          <text x="0" y="0" fill="#a1a1aa">Total Stars Earned</text>
          <text x="330" y="0" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-weight="700" fill="#fafafa">${fmt(totalStars)}</text>
        </g>
        <g transform="translate(0, 30)">
          <text x="0" y="0" fill="#a1a1aa">Contributions (1Y)</text>
          <text x="330" y="0" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-weight="700" fill="#e4e4e7">${fmt(yearlyContribs)}</text>
        </g>
        <g transform="translate(0, 60)">
          <text x="0" y="0" fill="#a1a1aa">Total Forks</text>
          <text x="330" y="0" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-weight="700" fill="#e4e4e7">${fmt(totalForks)}</text>
        </g>
        <g transform="translate(0, 90)">
          <text x="0" y="0" fill="#a1a1aa">Public Repositories / Followers</text>
          <text x="330" y="0" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-weight="700" fill="#e4e4e7">${fmt(publicRepos)} / ${fmt(followers)}</text>
        </g>
      </g>

      <!-- Minimalist Platinum Progress Ring -->
      <g transform="translate(450, 128)">
        <circle cx="0" cy="0" r="46" fill="none" stroke="#1f1f23" stroke-width="5"/>
        <circle cx="0" cy="0" r="46" fill="none" stroke="url(#ringPlatinum)" stroke-width="5" stroke-linecap="round"
                stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOffset}" transform="rotate(-90)" filter="url(#softGlow)">
          <animate attributeName="opacity" values="0.75;1;0.75" dur="4.2s" repeatCount="indefinite"/>
        </circle>
        <text x="0" y="7" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="24" font-weight="800" fill="#fafafa">${esc(rank.grade)}</text>
        <text x="0" y="23" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" fill="#71717a" letter-spacing="1.4">RANK</text>
      </g>
    </g>

    <!-- Right Languages Card -->
    <g transform="translate(608, 998)">
      <rect width="544" height="206" rx="16" fill="url(#cardGrad)" stroke="#27272a" stroke-width="1"/>
      <line x1="20" y1="0.75" x2="524" y2="0.75" stroke="#ffffff" stroke-opacity="0.14" stroke-width="1"/>
      ${specularBorderBeam(544, 206, 16, '11.0s', '3.0s', 120)}

      <text x="28" y="36" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="15" font-weight="600" fill="#fafafa">Language Distribution</text>
      <line x1="28" y1="50" x2="516" y2="50" stroke="#27272a" stroke-width="1"/>

      <g clip-path="url(#langClip)">
      ${langBars}
        <!-- Smooth liquid-glass sheen gliding across the language bar -->
        <rect x="-120" y="66" width="120" height="8" fill="url(#barSheen)">
          <animate attributeName="x" values="-120;560" dur="4.5s" repeatCount="indefinite"/>
        </rect>
      </g>

      ${langLegend}
    </g>

    <!-- ═══ LAYER 5: MINIMALIST FOOTER ═══ -->
    <line x1="48" y1="1232" x2="1152" y2="1232" stroke="#27272a" stroke-opacity="0.65" stroke-width="1"/>
    <line x1="48" y1="1232" x2="1152" y2="1232" stroke="#e4e4e7" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="84 1040" opacity="0.7" filter="url(#softGlow)">
      <animate attributeName="stroke-dashoffset" values="0;1124" dur="6.2s" repeatCount="indefinite"/>
    </line>
    <text x="48" y="1262" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11.5" fill="#71717a">晓屿. (@ldxm666)</text>
    <text x="1152" y="1262" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11.5" fill="#52525b">Control the layers beneath the abstraction.</text>
  </g>

  <!-- Crisp Outer Hairline -->
  <rect x="0.75" y="0.75" width="1198.5" height="1288.5" rx="21.5" fill="none" stroke="#27272a" stroke-width="1.2"/>
</svg>
`;
}

async function main() {
  const token = getToken();
  const user = await fetchUserData(token);
  const assetsDir = path.join(ROOT, 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });
  const svg = buildMinimalKineticSvg(user);
  fs.writeFileSync(path.join(assetsDir, 'profile.svg'), svg, 'utf8');
  console.log(`Generated assets/profile.svg (${svg.length} bytes) successfully.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
