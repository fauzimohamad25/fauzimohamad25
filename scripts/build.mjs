// Regenerates the data-driven SVGs in assets/. Run: GITHUB_TOKEN=... node scripts/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { languageMix, renderMasterBus, renderSequencer, renderTimeline } from './lib.mjs';

const LOGIN = process.env.PROFILE_LOGIN ?? 'islandersapiens';
const TOKEN = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
if (!TOKEN) throw new Error('Set GITHUB_TOKEN (or GH_TOKEN) to read the GitHub GraphQL API.');

const root = new URL('..', import.meta.url);
const out = (name, svg) => writeFileSync(new URL(`assets/${name}`, root), svg);

const query = `query($login:String!){ user(login:$login){
  repositories(ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC, first:100){
    totalCount
    nodes{ stargazerCount forkCount languages(first:10, orderBy:{field:SIZE, direction:DESC}){ edges{ size node{ name color } } } }
  }
  contributionsCollection{ contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount weekday } } } }
}}`;

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-readme-build' },
  body: JSON.stringify({ query, variables: { login: LOGIN } }),
});
const json = await res.json();
if (!res.ok || json.errors) throw new Error(`GitHub API error: ${res.status} ${JSON.stringify(json.errors ?? json)}`);

const u = json.data.user;
const cal = u.contributionsCollection.contributionCalendar;
const weeks = cal.weeks.map((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount, weekday: d.weekday })));
const days = weeks.flat();
const repos = u.repositories.nodes;
const now = new Date();
const date = now.toISOString().slice(0, 10);

out('timeline.svg', renderTimeline(JSON.parse(readFileSync(new URL('data/career.json', root))), now));
out('sequencer.svg', renderSequencer({ weeks, total: cal.totalContributions }, date));
out('master-bus.svg', renderMasterBus({
  repos: u.repositories.totalCount,
  total: cal.totalContributions,
  stars: repos.reduce((s, r) => s + r.stargazerCount, 0),
  forks: repos.reduce((s, r) => s + r.forkCount, 0),
  langs: languageMix(repos),
  days,
}, LOGIN, date));

console.log(`ok: ${cal.totalContributions} contributions, ${u.repositories.totalCount} repos, ${date}`);
