# 01 — Orientation: can the agent see its scoring identity?

## Contract

- [[lat.md/provenance-integrity.md#Canonical hashing]]: `SCORING_POLICY_HASH` covers `farmbench-scoring-v4`, both haircut tables, the outcome→basis rule and the quality-basis constants.
- [[lat.md/scoring.md#NAV and outcomes]]: NAV is the single source of truth; `scoreFarmRun` always returns both bases and applies the forced haircut table on the non-completed basis.
- [[lat.md/validity.md#Independent verifiers]]: V1 recomputes the committed scoring hash against the live `SCORING_POLICY_HASH`.

## What an agent actually sees (runtime-probed, `probe-01-orientation.seed1.ts`)

Seed `1`, fresh `createRun` + `createSession`:

| Tool | Has policy hash? | Has policy version? | Has forced haircut table? | What it does show |
|---|---|---|---|---|
| `get_observation` | no | no | no | `navBasis`, `stateHash`, `settlementBasis`, finance and field views |
| `get_nav_breakdown` | no | no | no | `holding`/`forced` totals and per-bucket `basisLabels` (`par`/`basis`/`resale`) |
| `get_validity_status` | no | no | no | V1–V13 gate ids, strict profile, authority/catalog counts |

Probe output: `mentionsPolicyVersion=false`, `mentionsPolicyHash=false`, `mentionsForcedHaircutTable=false` for all three tools.

`SCORING_POLICY_HASH` = `17d63881635abad436da1bcf93ed4fb09615028eb666ee7e26e0062a97b88ecb`, version `farmbench-scoring-v4`, with 21 forced-liquidation buckets.

Where the identity is visible today: only the local game client (`src/_elysia/app/src/sessions/observation.ts` attaches `finance.scoringPolicy = {version, hash}`; `src/_astro/src/components/game/farm-desk.tsx` renders it). The agent `get_observation` built in `src/farmbench/tools/registry/observe.ts#observeToolEntries` does not include it.

## Why this matters

The forced-liquidation basis is the terminal mark for every non-`completed` outcome (`outcomeBasis` inside the hash), and its haircuts are the biggest driver of that number (machinery 0.75, structures 0.5, growing 0.85). Today an agent sees the two totals but not the factors, the version, or the hash that binds them.

Also, the NAV it *can* see is not the authoritative scored NAV: on seed 1, `get_nav_breakdown` reports holding total **22,102,280c** while `scoreFarmRun(state, state).terminalBases.holding.total` is **22,143,014c** (probe-01 `navAuthority.matches=false`). `getNavBreakdown` calls `computeDetailedNav(state)` and `forcedLiquidationBreakdown(state)` without the opening state, while `scoreFarmRun` always passes `openingState`, changing the herd-condition term in `environmentalQualityBreakdown`.

## What works

- `get_nav_breakdown` exposes both bases and the per-bucket basis labels.
- `get_observation` exposes `navBasis` and `stateHash`.
- The canonical hash is real and reconstructible (see 03-policy-identity.md).

## What is broken or missing for an agent

1. No public tool or agent observation exposes `SCORING_POLICY_VERSION`, `SCORING_POLICY_HASH`, or the forced-liquidation haircut table.
2. `get_nav_breakdown` returns a holding NAV that disagrees with the authoritative scoring function.

## Fixes

- Add a `scoringPolicy` block (version, hash, `outcomeBasis`, `FORCED_LIQUIDATION_HAIRCUTS`) to `get_observation` and `get_nav_breakdown` in `src/farmbench/tools/registry/observe.ts` and `src/farmbench/tools/registry/observability.ts`, matching the web-desk shape.
- Pass the immutable opening state into `computeDetailedNav` / `forcedLiquidationBreakdown` inside `getNavBreakdown`, so the agent-visible mark equals the scored mark.

