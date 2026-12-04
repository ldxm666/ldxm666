#!/usr/bin/env node
/**
 * Generates self-hosted dark-cyber GitHub Stats & Top Languages SVGs
 * (`assets/stats.svg` and `assets/top-langs.svg`) directly from GitHub GraphQL API.
 * Zero external dependencies — works locally (via `gh auth token`) and in GitHub Actions.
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

async function fetchStats(token) {
  const query = `
    query($login: String!) {
      user(login: $login) {
        name
        login
        followers { totalCount }
        repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
          totalCount
          nodes {
            name
            stargazerCount
            forkCount
            languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node { name color }
              }
            }
          }
        }
        contributionsCollection {
          totalCommitContributions
          totalPullRequestContributions
          totalIssueContributions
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
      'User-Agent': 'ldxm666-profile-stats',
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

function renderStatsSvg(user) {
  const repos = user.repositories.nodes || [];
  const totalStars = repos.reduce((s, r) => s + (r.stargazerCount || 0), 0);
  const totalForks = repos.reduce((s, r) => s + (r.forkCount || 0), 0);
  const publicRepos = user.repositories.totalCount || repos.length;
  const followers = user.followers?.totalCount || 0;
  const cc = user.contributionsCollection || {};
  const yearlyContribs = cc.contributionCalendar?.totalContributions || cc.totalCommitContributions || 0;
  const rank = computeRank(totalStars, yearlyContribs, followers, publicRepos);

  const circumference = 2 * Math.PI * 38;
  const dashOffset = (circumference * (1 - rank.pct / 100)).toFixed(1);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 495 195" width="495" height="195" role="img" aria-label="${esc(USERNAME)} GitHub Stats">
  <defs>
    <linearGradient id="stBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#080d18"/>
      <stop offset="100%" stop-color="#0b1324"/>
    </linearGradient>
    <linearGradient id="ringG" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#22d3ee"/>
      <stop offset="55%" stop-color="#34d399"/>
      <stop offset="100%" stop-color="#a78bfa"/>
    </linearGradient>
  </defs>

  <rect x="0.75" y="0.75" width="493.5" height="193.5" rx="12" fill="url(#stBg)" stroke="#1e2f4d" stroke-width="1.2"/>

  <text x="24" y="34" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="16" font-weight="700" fill="#22d3ee">${esc(user.name || USERNAME)}'s GitHub Stats</text>
  <line x1="24" y1="46" x2="471" y2="46" stroke="#18253d" stroke-width="1"/>

  <!-- Metric Rows -->
  <g transform="translate(24, 72)" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="13.5">
    <g transform="translate(0, 0)">
      <circle cx="6" cy="-4" r="3.5" fill="#fbbf24"/>
      <text x="18" y="0" fill="#cbd5e1">Total Stars Earned</text>
      <text x="295" y="0" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-weight="700" fill="#f8fafc">${fmt(totalStars)}</text>
    </g>
    <g transform="translate(0, 27)">
      <circle cx="6" cy="-4" r="3.5" fill="#34d399"/>
      <text x="18" y="0" fill="#cbd5e1">Contributions (1Y)</text>
      <text x="295" y="0" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-weight="700" fill="#f8fafc">${fmt(yearlyContribs)}</text>
    </g>
    <g transform="translate(0, 54)">
      <circle cx="6" cy="-4" r="3.5" fill="#22d3ee"/>
      <text x="18" y="0" fill="#cbd5e1">Total Forks</text>
      <text x="295" y="0" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-weight="700" fill="#f8fafc">${fmt(totalForks)}</text>
    </g>
    <g transform="translate(0, 81)">
      <circle cx="6" cy="-4" r="3.5" fill="#a78bfa"/>
      <text x="18" y="0" fill="#cbd5e1">Public Repos / Followers</text>
      <text x="295" y="0" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-weight="700" fill="#f8fafc">${fmt(publicRepos)} / ${fmt(followers)}</text>
    </g>
  </g>

  <!-- Rank Ring -->
  <g transform="translate(410, 118)">
    <circle cx="0" cy="0" r="38" fill="none" stroke="#162238" stroke-width="6.5"/>
    <circle cx="0" cy="0" r="38" fill="none" stroke="url(#ringG)" stroke-width="6.5" stroke-linecap="round"
            stroke-dasharray="${circumference.toFixed(1)}" stroke-dashoffset="${dashOffset}" transform="rotate(-90)"/>
    <text x="0" y="6" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="22" font-weight="800" fill="#f8fafc">${esc(rank.grade)}</text>
    <text x="0" y="22" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" fill="#64748b">RANK</text>
  </g>
</svg>
`;
}

function renderTopLangsSvg(user) {
  const repos = user.repositories.nodes || [];
  const totals = new Map();
  for (const r of repos) {
    // Exclude profile repo SVG bloat so language stats reflect real engineering code
    if (r.name.toLowerCase() === USERNAME.toLowerCase()) continue;
    for (const edge of r.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name) continue;
      const prev = totals.get(name) || { name, size: 0, color: edge.node?.color || '#38bdf8' };
      prev.size += edge.size || 0;
      totals.set(name, prev);
    }
  }

  const sorted = [...totals.values()].sort((a, b) => b.size - a.size).slice(0, 6);
  const grandTotal = Math.max(1, sorted.reduce((s, l) => s + l.size, 0));

  const barW = 352;
  let curX = 24;
  const barSegments = sorted.map((l, idx) => {
    const pct = (l.size / grandTotal) * 100;
    const w = idx === sorted.length - 1 ? Math.max(2, 24 + barW - curX) : Math.max(3, (pct / 100) * barW);
    const seg = `<rect x="${curX.toFixed(1)}" y="60" width="${w.toFixed(1)}" height="10" fill="${esc(l.color)}"/>`;
    curX += w;
    return seg;
  });

  const legendItems = sorted.map((l, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 24 + col * 184;
    const y = 98 + row * 30;
    const pct = ((l.size / grandTotal) * 100).toFixed(1);
    return `
    <g transform="translate(${x}, ${y})">
      <circle cx="5" cy="-4" r="4.5" fill="${esc(l.color)}"/>
      <text x="16" y="0" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="13" fill="#e2e8f0">${esc(l.name)}</text>
      <text x="164" y="0" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="12" fill="#94a3b8">${pct}%</text>
    </g>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 195" width="400" height="195" role="img" aria-label="${esc(USERNAME)} Most Used Languages">
  <defs>
    <linearGradient id="lgBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#080d18"/>
      <stop offset="100%" stop-color="#0b1324"/>
    </linearGradient>
    <clipPath id="barClip">
      <rect x="24" y="60" width="${barW}" height="10" rx="5"/>
    </clipPath>
  </defs>

  <rect x="0.75" y="0.75" width="398.5" height="193.5" rx="12" fill="url(#lgBg)" stroke="#1e2f4d" stroke-width="1.2"/>

  <text x="24" y="34" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="16" font-weight="700" fill="#22d3ee">Most Used Languages</text>
  <line x1="24" y1="46" x2="376" y2="46" stroke="#18253d" stroke-width="1"/>

  <g clip-path="url(#barClip)">
    ${barSegments.join('\n    ')}
  </g>

  ${legendItems.join('')}
</svg>
`;
}

async function main() {
  const token = getToken();
  const user = await fetchStats(token);
  const assetsDir = path.join(ROOT, 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });
  fs.writeFileSync(path.join(assetsDir, 'stats.svg'), renderStatsSvg(user), 'utf8');
  fs.writeFileSync(path.join(assetsDir, 'top-langs.svg'), renderTopLangsSvg(user), 'utf8');
  console.log('Generated assets/stats.svg and assets/top-langs.svg successfully.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
