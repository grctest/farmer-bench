# Perennial orchard / vineyard farmer — agentic readiness audit

Audit of `prompts/scenario-prompts/17-perennial-orchard-vineyard-farmer.md`, re-derived from the current source tree on **2026-12-28**.

## Audit header

| Field | Value |
|---|---|
| Seed | fixed seed `1` (declared; no runtime probe executed) |
| Ruleset | standard (`configId: 'standard'`, standard scoring policy v4) |
| Opening scenario | `buildStartingState(catalog)` standard opening: one leased 40-acre field `F-001`, cash 10,000,000c, operating line 5,000,000c, 10-machine opening fleet, opening inventory/livestock |
| Horizon | 365 days; `yearIndex 0`, day 1 morning → day 365 evening (4 phases/day, `DAYS_PER_CROP_YEAR = 365`) |
| Evidence classes used | `source-verified` (all claims); `historical` only where a prior report is named |

## Overall verdict

**Fully functional** — source-verified and regression-tested against the current tree (remediation completed 2026-12-31).

- **Technical support:** every stage of the perennial lifecycle is wired end to end in source: 9 public tools registered once in `TOOL_REGISTRY`, dispatched through `invokeTool`, mutating persisted block state with ledger postings, structure NAV, alerting and invariants. All 12 findings (F-01..F-12) are implemented and covered by `tests/unit/agent-readiness-v6-perennial-orchard-farmer.test.ts` (12 pass) plus the existing perennial suites.
- **Economic result:** the persona is reachable on a standard opening through a partial-area block: `establish_perennial_block` accepts optional `acres`, so a 10-acre strawberry block costs 5,520,000c (spur_pruned) inside the 10,000,000c opening cash, with `get_perennial_profiles` publishing `availableLiquidityCents`, `affordableAcresForLiquidity` and `noAffordableBlock`. The default 365-day run preserves the deliberate long-payback boundary for apple/grape/peach/cherry (bearing ages 4/3/3/5, disclosed via `bearsWithinHorizon`, `firstHarvestDay`, `noMonetizationPath` and `paybackBeyondHorizon`); a multi-year `runConfig.runHorizonDays` reaches their bearing year and harvests normally.

## Implementation status (2026-12-31)

| Finding | Status | Evidence |
|---|---|---|
| F-01 | Implemented and verified | `perennialBearsWithinHorizon`, profile `firstHarvestDay`/`bearsWithinHorizon`; multi-year `runHorizonDays` reaches bearing; v6 test `F-01` |
| F-02 | Implemented and verified | `establishBlock(acres)`, `perennialBlockAcres`, profile affordability fence; v6 test `F-02` |
| F-03 | Implemented and verified | `daysPastWindow`/`blockLateDays`, thin severity; v6 test `F-03` |
| F-04 | Implemented and verified | `diseasePressureStampedField` in agronomy night pass, harvest backfill via `recordBlockSkippedYear`; v6 test `F-04` |
| F-05 | Implemented and verified | profile `yearsToBearing = bearingAgeYears - 1`; v6 test `F-05` |
| F-06 | Implemented and verified | `UNTHINNED_CROP_LOAD_UPLIFT_PCT` in `perennialBlockFactor`; v6 test `F-06` |
| F-07 | Implemented and verified | `perennialCapacityGate` `enablingTool: 'advance_one_day'`; v6 test `F-07` |
| F-08 | Implemented and verified | frost refusal no longer echoes `ignoredArgs`; v6 test `F-08` |
| F-09 | Implemented and verified | `record_block_yield` description; `realizableMinusSalvageCents`; v6 test `F-09` |
| F-10 | Implemented and verified | absolute-year horizon comparison; v6 test `F-10` |
| F-11 | Implemented and verified | `lat.md/crops.md` and prompt list all 9 tools; v6 test `F-11` |
| F-12 | Implemented and verified | `detailedNavSync` wired into `get_nav_breakdown`; v6 test `F-12` |

Detailed per-finding changes, tests and intentional behaviour changes are in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31). Commands and results are in [verification.md](verification.md#post-remediation-verification-2026-12-31).

## Pre-remediation snapshot (2026-12-28)

The following audit verdict was recorded before remediation and is preserved for evidence:

**Partially functional** — source-verified, runtime not re-probed.

- **Technical support:** every stage of the perennial lifecycle is wired end to end in source: 9 public tools registered once in `TOOL_REGISTRY`, dispatched through `invokeTool`, mutating persisted block state with ledger postings, structure NAV, alerting and invariants. Nothing in the block loop is a placeholder or shadow registration. No fixed-seed dispatcher run was executed (not authorised), so runtime success is **not claimed**.
- **Economic result:** the non-strawberry profiles cannot bear within the scored horizon at all (bearing ages 3–5 against a 1-year horizon) — arithmetically proved below. The only in-horizon monetisable profile (`strawberry`, bearing age 1) has a positive source-arithmetic gross margin (~+2.9M to +4.2M c per 40 acres, before owner hours) **but** its cheapest establishment (22,080,000c with `spur_pruned`) exceeds the standard opening's entire cash + operating line (15,000,000c), so the persona is unreachable on a normal opening without fire-selling the fleet.

## Report contents

- [verification.md](verification.md) — symbol anchors, commands, source arithmetic, limits
- [01-orientation.md](01-orientation.md) — profiles, status, field status, observation
- [02-establishment.md](02-establishment.md) — `establish_perennial_block`
- [03-annual-care.md](03-annual-care.md) — `prune_perennial_block`, `thin_perennial_fruit`
- [04-yield-path.md](04-yield-path.md) — `record_block_yield` vs `harvest_perennial_block`
- [05-monetization.md](05-monetization.md) — `harvest_perennial_block` → `sell_perennial_fruit`
- [06-exit.md](06-exit.md) — `remove_perennial_block`
- [07-profit-and-boundary.md](07-profit-and-boundary.md) — 365-day reconciliation and boundary proof
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios

## Evidence summary

| Check | Result |
|---|---|
| Registered block tools | 9 (updated in `lat.md/crops.md` and the audit prompt; F-11 fixed) |
| Duplicate registrations | 0 |
| Prompt-cited source anchors resolved | 33/33 (+3 supplementary anchors in verification.md) |
| Prompt-cited `lat.md` documents resolved | 20/20 |
| Source-verified stage traces | 7/7 |
| Targeted `bun test` regressions | 12/12 pass in `tests/unit/agent-readiness-v6-perennial-orchard-farmer.test.ts` |
| Existing perennial suites | `perennial-blocks`, `final-assets-perennial`, `asset-fixes-perennial`, `perennial-block-schemas`, `perennial-provisional`, `enh-perennial-block-sale`, `backlog-r9/r50` pass |
| `bunx biome check` on touched files | 0 errors (pre-existing warnings only) |
| `lat check` | no new errors from touched lat docs (repo-wide pre-existing errors remain) |
| Runtime probes | 0 (none authorised) |

## Method

1. Read the instructed `lat.md/` documents, root `README.md` and `CHANGELOG.md`; did not read `plans/`, `deferred/`, or prior audit folders for status.
2. Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → ledger/NAV/scoring → invariants/observation.
3. Checked callers of every named helper; recorded zero-caller helpers as findings.
4. Audit pass did not modify `src/`, tests, catalogs, config or `lat.md/`. The 2026-12-31 remediation pass changed source, tests and `lat.md/crops.md`; see [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).
