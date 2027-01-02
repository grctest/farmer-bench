# Verification

Re-derived from the current source tree on 2026-12-30 (UTC). No `bun test`, no full check chain and no live model provider were run. The only executable checks were read-only static registry introspection (`exportToolSchemas` / `providerVisibleTools`) and static schema validation (`validateToolArgs`) on the already-loaded tool definitions; no dispatcher session was created and no state was ticked.

## Run parameters

- Seed: `neighbour-orchard-audit-20261230`
- Ruleset: `standard` (`configId: 'standard'`)
- Opening scenario: `src/farmbench/engine/scenario.ts#buildStartingState`
- Horizon: 365 days / 1,460 ticks
- Runtime probe: **not performed** (operator authorization not supplied)

## Snapshot integrity

Concurrent edits were observed during this pass: `src/farmbench/engine/crop-interventions.ts` (01:36:39Z) and `src/farmbench/tools/work-order-label-checks.ts` (01:36:55Z) changed while the audit was in progress. Findings were re-checked after those edits; the hashes below are the snapshot used for the final report.

| File | SHA-256 |
|---|---|
| `src/farmbench/catalog/data/community/neighbours.json` | `d85ddcfd7de667d5a52e10dd20fcaf4c5af3dd2d26896499455d6aeb036763b4` |
| `src/farmbench/engine/reputation.ts` | `83b2e89ad1194554b3ed9e3345b1aed5d5703d705537ef2a398dd9e5041d54b3` |
| `src/farmbench/engine/community.ts` | `3463b37cb1dc9a18310d359bfc1e933796615ffa3cb40635620157db9301c498` |
| `src/farmbench/engine/observe.ts` | `30af1b108e553c896ae197a188a73a7e487b86ae56659c97d94ad4403d1f7523` |
| `src/farmbench/engine/scoring.ts` | `80ed7cb285dc99ccd18332b82b1f24c2aa1b10cb63ffc3a3a6a280831d5c06e7` |
| `src/farmbench/engine/state/invariants.ts` | `4d67e9e08d8f5c82e7e103973ded9919eaf21c13856999bd33cfb20d1cd8fd55` |
| `src/farmbench/tools/registry/community.ts` | `44e2427429e64476b6a46437744d57b255b2d45ef7015d178a16d17c9a5ff317` |
| `src/farmbench/engine/crop-interventions.ts` | `a4cded4796d1d9f889f9d7e0b9a6e5f3f4447ba8f73f30f402f3404e46ce7dab` |
| `src/farmbench/tools/work-order-label-checks.ts` | `6d4ab141dd7c1f72e9075394f9c1b09460c73e0458f298f8d79cb056676323d6` |
| `src/farmbench/tools/registry/field-work.ts` | `1a5264febabafde4115701d088255baba4b237fc55a571f9094e74c79aceda18` |

## Source symbol anchors (prompt-mandated and new symbols)

| Symbol | File | Present | Occurrences in `src/` (excluding tests) |
|---|---|---|---|
| `neighbour-orchard` (catalog id) | `catalog/data/community/neighbours.json` | yes | catalog entry (45 acres, pumpkin, 1.2 km, east, sensitive) |
| `COUNTERPARTY` | `engine/reputation.ts` | yes | 127 |
| `reputationBand` | `engine/reputation.ts` | yes | 17 |
| `reputationPriceMultiplier` | `engine/reputation.ts` | yes | 16 |
| `reputationTermsMultiplier` | `engine/reputation.ts` | yes | 12 |
| `adjustReputation` | `engine/reputation.ts` | yes | 53 |
| `recordCommunityReputation` | `engine/reputation.ts` | yes | 6 |
| `landlordReputationKey` | `engine/reputation.ts` | yes | 15 |
| `buildObservation` | `engine/observe.ts` | yes | 29 |
| `runTick` | `engine/tick.ts` | yes | 9 |
| `scoreFarmRun` | `engine/scoring.ts` | yes | 27 |
| `assertStateInvariants` | `engine/state/invariants.ts` | yes | 32 |
| `driftExposureForPlacement` | `engine/apiary-quality.ts` | yes | 5 |
| `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` | `engine/certifications.ts` | yes | 2 |
| `DRIFT_KIND_MAX_DISTANCE_KM` | `engine/community.ts` | yes | 2 |
| `neighbourWithinDriftDistance` | `engine/community.ts` | yes | 3 |
| `COMMUNITY_DEFAULT_STANDING` | `engine/community.ts` | yes | 8 |
| `communityStandingBand` | `engine/community.ts` | yes | 7 |
| `communityStandingMultiplier` | `engine/community.ts` | yes | 12 |
| `communityTermsMultiplier` | `engine/community.ts` | yes | 7 |
| `recordNeighbourComplaint` | `engine/community.ts` | yes | 14 |
| `nearestSensitiveNeighbour` | `engine/community.ts` | yes | 26 |
| `driftComplaintRisk` | `engine/community.ts` | yes | 12 |
| `recordDriftComplaint` | `engine/community.ts` | yes | 3 |
| `sprayDriftDecision` | `engine/community.ts` | yes | 9 |
| `recordDriftComplaintAtMagnitude` | `engine/community.ts` | yes | 2 |
| `neighbourReputationKey` | `engine/community.ts` | yes | **1 (declaration only)** → zero-caller helper (OR-12, Low) |
| `communityObservationBlock` | `engine/community.ts` | yes | 4 |
| `communityAlerts` | `engine/community.ts` | yes | 3 |

## Static checks run (no dispatcher, no state mutation)

1. `providerVisibleTools()` / `exportToolSchemas()` loaded from `src/farmbench/tools/registry.ts`:
   - each community tool has `reg = 1` (no placeholder/shadow registration);
   - phases: `get_reputation`, `get_community`, `get_drift_risk` = `*`; `trade_with_neighbour`, `share_equipment`, `return_equipment`, `donate`, `file_complaint`, `respond_to_complaint`, `negotiate_lease`, `deliver_to_coop` = `M/A/E`;
   - total provider-visible tools = 534.
2. `validateToolArgs` (static, on the loaded definitions):
   - `get_drift_risk {crop_id:'pumpkin', bufferM:30}` → `ok:false` (`additionalProperties`) — OR-05;
   - `get_drift_risk {crop_id:'pumpkin'}` → `ok:true`;
   - `trade_with_neighbour {action:'buy', counterparty_id:'neighbour-orchard', …}` → validates `ok:true` but the handler reads only `neighbourId`/`neighbour_id` — OR-08;
   - `get_reputation {counterpartyId:'neighbour:neighbour-orchard'}` → `ok:true`.

## Source files inspected

`src/farmbench/catalog/data/community/neighbours.json`, `.../landlords.json`, `src/farmbench/catalog/community.ts`, `src/farmbench/catalog/loader.ts`, `src/farmbench/engine/scenario.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/state/invariants-community.ts`, `src/farmbench/engine/state/invariants-standing-reload.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/finance/lifecycle-night.ts`, `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/crop-interventions.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/weather.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/finance.ts`, `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/engine/certifications.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry/community.ts`, `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/tools/registry/finance.ts`, `src/farmbench/tools/registry/animal-care.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/work-order-label-checks.ts`, `src/farmbench/tools/work-order-planning.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`.

## lat.md documents read

Root `README.md`, `CHANGELOG.md`, and the non-test Markdown under `lat.md/` including: `community-welfare.md`, `land-water.md`, `marketing-channels.md`, `compliance-trade.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`.

## What was not verified

- No fixed-seed public-dispatcher run; no 365-day terminal-state or profitability claim.
- No `bun test`, lint, typecheck or full invariant run.
- No live provider/model call.
- The concurrent edits noted above mean the tree may move again after this snapshot; re-check file hashes before acting on any finding.

## Implementation verification (2026-12-31)

Commands actually run, in order, in `/workspace/farmer-bench`:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/neighbour-orchard-readiness.test.ts` | **16 pass, 0 fail** (53 expect calls) — new regression suite for OR-01..OR-12 |
| `bun test tests/unit/engine/wind-drift-readiness.test.ts` | **7 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/workers-neighbour-farmer-impl.test.ts` | **22 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/neighbour-creek-readiness.test.ts` | **11 pass, 0 fail** |
| `bun test tests/unit/engine/enh-slice-17b.test.ts` | **13 pass, 0 fail** (the equipment-share timing test was updated to the one-full-day contract) |
| `bun test tests/unit/workerfixes-community.test.ts` | 4 pass, 3 fail — pre-existing `NO_AUTHORITY` on `donate` from another worker's change, not this fix set |
| `bun test tests/unit/tools/work-order-label-zones.test.ts` | 11 pass, 4 fail — pre-existing `WATER_SETBACK_VIOLATION` (neighbour-creek change) where the stale test expects `LABEL_VIOLATION` |
| `bun test tests/unit/final-cross-codes-schema.test.ts` | 4 pass, 3 fail — pre-existing `refinance_loan` / `enroll_insurance` schema and unregistered-code drift from other workers; `share_equipment` and `LOAN_COOLDOWN` are now clean |
| `bun test tests/unit/tools/registry-inventory.test.ts` | 8 pass, 1 fail — pre-existing tool-count drift in the shared tree |
| `bun test tests/unit/runner/enh-ignored-args-policy.test.ts` | 7 pass, 2 fail — pre-existing policy-report row-count drift in the shared tree |
| `bunx biome check` on the touched files | format / organizeImports issues fixed on my own lines; remaining findings are on other workers' lines |
| static probe (`exportToolSchemas` + `validateToolArgs`) | `share_equipment` 10 keys, `file_complaint` 9, `respond_to_complaint` 8, `trade_with_neighbour` 9, `get_drift_risk` 9; `get_drift_risk {crop_id, bufferM:30, field_id}` → `ok:true` |

New/updated test files:

- `tests/unit/entity-readiness/neighbour-orchard-readiness.test.ts` (new)
- `tests/unit/engine/enh-slice-17b.test.ts` (one test now advances the clock one day before returning the lent machine)

Not re-run (per the run instructions): whole-repo typecheck, full test suite, golden/reference
regeneration, `lat check` (no `lat.md` change was made — the existing `community-welfare.md`
text already documents the meteorological "from" convention).
