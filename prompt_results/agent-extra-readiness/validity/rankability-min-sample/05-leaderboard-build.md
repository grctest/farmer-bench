# Stage 5 - Leaderboard build

## Does `buildLeaderboard` consume only rankable outcomes?

**By default yes (source-verified).**

`buildLeaderboard` (results.ts:1090-1211):

1. rejects an empty input (1098-1100);
2. validates every record with `validateRunResultRecord` (1101);
3. throws if any record is excluded/failed unless `allowExcluded` (1102-1109);
4. requires one season, unique run ids, and groups by
   `JSON.stringify([provider, modelKey])` (1110-1136);
5. enforces `MIN_RANKED_ATTEMPTS` per group only when
   `options.publication === true` (1137-1144);
6. sorts each group by terminal NAV, takes the median via
   `medianTerminalNavCents`, and labels `navBasis` `holding`/`forced`/`mixed`
   (1146-1188);
7. annotates `smallSample` groups and ranks entries by median with shared ranks
   on exact ties (1193-1225).

`buildSeasonLeaderboard` passes only `isRankable` manifests (unless the audit
view) and defaults the basis to `forced` (reports.ts:252-268).

## Gaps

- `allowExcluded: true` lets a caller rank failed attempts without any output
  marker.
- A mixed-basis group (`navBasis: 'mixed'`) is allowed; the docs say the basis
  defaults to forced to make completed and bankrupt attempts share a mark, but
  nothing rejects mixed.
