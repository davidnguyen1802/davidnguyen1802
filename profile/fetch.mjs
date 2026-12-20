// Reads public GitHub data for the profile and saves it to
// profile/data/github.json.
//   GITHUB_TOKEN=... node profile/fetch.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const { username, languages: languagesConfig = {} } = JSON.parse(readFileSync(here('./config.json'), 'utf8'));
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log('GITHUB_TOKEN is not set: skipping the fetch. The cards will use sample data.');
  process.exit(0);
}

async function gql(query, variables = {}) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'profile-cards',
    },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.errors) {
    throw new Error(`GitHub GraphQL ${res.status}: ${JSON.stringify(body.errors ?? body)}`);
  }
  return body.data;
}

const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

// 1. Profile, contribution calendar (past year), PRs, issues, followers.
const { user } = await gql(
  `query($login: String!) {
    user(login: $login) {
      login
      followers { totalCount }
      pullRequests { totalCount }
      issues { totalCount }
      publicRepos: repositories(privacy: PUBLIC, ownerAffiliations: OWNER) { totalCount }
      contributionsCollection {
        contributionYears
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount contributionLevel } }
        }
      }
    }
  }`,
  { login: username },
);
if (!user) throw new Error(`No GitHub user called ${username}`);

// 2. Commits, all time: one contributionsCollection per year.
const years = user.contributionsCollection.contributionYears;
const yearQuery = years
  .map(
    (y) =>
      `y${y}: contributionsCollection(from: "${y}-01-01T00:00:00Z", to: "${y}-12-31T23:59:59Z") { totalCommitContributions }`,
  )
  .join('\n');
const yearData = years.length
  ? (await gql(`query($login: String!) { user(login: $login) { ${yearQuery} } }`, { login: username })).user
  : {};
const commits = Object.values(yearData).reduce((s, y) => s + y.totalCommitContributions, 0);

// 3. Public, non-fork repos: stars and language sizes.
let stars = 0;
const langs = new Map();
let after = null;
for (let page = 0; page < 20; page++) {
  const { user: u } = await gql(
    `query($login: String!, $after: String) {
      user(login: $login) {
        repositories(first: 100, after: $after, privacy: PUBLIC, ownerAffiliations: OWNER, isFork: false) {
          pageInfo { hasNextPage endCursor }
          nodes {
            stargazerCount
            languages(first: 30, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name color } } }
          }
        }
      }
    }`,
    { login: username, after },
  );
  for (const repo of u.repositories.nodes) {
    stars += repo.stargazerCount;
    for (const { size, node } of repo.languages.edges) {
      const l = langs.get(node.name) ?? { name: node.name, size: 0, color: node.color };
      l.size += size;
      langs.set(node.name, l);
    }
  }
  if (!u.repositories.pageInfo.hasNextPage) break;
  after = u.repositories.pageInfo.endCursor;
}

// 4. Extra repos you work on but don't own (e.g. an organisation's), listed
//    in config.languages.extraRepos as "owner/name": their language sizes.
for (const full of languagesConfig.extraRepos ?? []) {
  const [owner, name] = full.split('/');
  if (owner.toLowerCase() === username.toLowerCase()) continue; // already counted
  const { repository } = await gql(
    `query($owner: String!, $name: String!) {
      repository(owner: $owner, name: $name) {
        isPrivate
        languages(first: 30, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name color } } }
      }
    }`,
    { owner, name },
  );
  if (!repository || repository.isPrivate) {
    console.log(`Skipping ${full}: not found or not public.`);
    continue;
  }
  for (const { size, node } of repository.languages.edges) {
    const l = langs.get(node.name) ?? { name: node.name, size: 0, color: node.color };
    l.size += size;
    langs.set(node.name, l);
  }
}

const cal = user.contributionsCollection.contributionCalendar;
const days = cal.weeks.flatMap((w) =>
  w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount, level: LEVEL[d.contributionLevel] ?? 0 })),
);

const out = {
  fetchedAt: new Date().toISOString(),
  login: user.login,
  totals: {
    commits,
    pullRequests: user.pullRequests.totalCount,
    issues: user.issues.totalCount,
    stars,
    repos: user.publicRepos.totalCount,
    followers: user.followers.totalCount,
  },
  calendar: { total: cal.totalContributions, days },
  languages: [...langs.values()].sort((a, b) => b.size - a.size),
};

mkdirSync(here('./data/'), { recursive: true });
writeFileSync(here('./data/github.json'), JSON.stringify(out, null, 2) + '\n');
console.log(
  `Saved profile/data/github.json: ${commits} commits, ${out.totals.pullRequests} PRs, ${out.totals.issues} issues, ${stars} stars, ${out.totals.repos} repos, ${cal.totalContributions} contributions in the past year.`,
);
