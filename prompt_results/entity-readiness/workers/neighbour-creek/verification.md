# Verification

Source-only re-verification on 2026-12-30 against the current `src/` and `lat.md/` tree.
No runtime probe, no `bun test`, no live model provider.

## Method

1. Read the non-test `lat.md/` docs named by the prompt (`community-welfare`, `land-water`,
   `marketing-channels`, `compliance-trade`, `finance-night`, `scoring`, `tool-catalog`,
   `tool-domains`, `tool-plumbing`, `tools`) plus `README.md` and `CHANGELOG.md`.
2. Re-derived current behaviour from source, starting at `TOOL_REGISTRY` →
   `availableToolsForState` / `providerVisibleTools` → `invokeTool`, then handler → engine mutation
   → tick/Night → observation → ledger/scoring → invariants.
3. Checked every named helper for callers; verified schema parity by reading the generated
   `input-schema-fallbacks.json` and `COMMON_TOOL_ARG_KEYS`.
4. Recorded the fixed audit protocol (seed `farmbench`, ruleset `standard`, default opening,
   365-day horizon) even though no dispatcher run was executed.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `engine/community.ts#WATER_SETBACK_NEIGHBOUR_ID` | yes | yes | yes | 2 |
| `engine/community.ts#WATER_SETBACK_MIN_DISTANCE_M` | yes | yes | yes | 3 |
| `engine/community.ts#waterSetbackGate` | yes | yes | yes | 3 |
| `engine/water-rights.ts#fieldSetbackDistancesFromFeatures` | yes | yes | yes | 3 |
| `engine/community.ts#communityStandingBand` | yes | yes | yes | n/a |
| `engine/community.ts#communityStandingMultiplier` | yes | yes | yes | n/a |
| `engine/community.ts#communityTermsMultiplier` | yes | yes | yes | n/a |
| `engine/community.ts#adjustNeighbourStanding` | yes | yes | yes | n/a |
| `engine/community.ts#recordNeighbourComplaint` | yes | yes | yes | 14 |
| `engine/community.ts#recordDriftComplaint` | yes | yes | yes | 3 |
| `engine/community.ts#neighbourIsDriftExposed` | yes | yes | yes | 6 |
| `engine/community.ts#nearestSensitiveNeighbour` | yes | yes | yes | 26 |
| `engine/community.ts#neighbourReputationKey` | yes | yes | yes | 1 |
| `engine/reputation.ts#COUNTERPARTY` | yes | yes | yes | 127 |
| `engine/reputation.ts#DEFAULT_REPUTATION_SCORE` | yes | yes | yes | 5 |
| `engine/reputation.ts#reputationBand` | yes | yes | yes | 17 |
| `engine/reputation.ts#reputationPriceMultiplier` | yes | yes | yes | 16 |
| `engine/reputation.ts#reputationTermsMultiplier` | yes | yes | yes | 12 |
| `engine/reputation.ts#adjustReputation` | yes | yes | yes | 53 |
| `engine/reputation.ts#recordCommunityReputation` | yes | yes | yes | 6 |
| `engine/reputation.ts#landlordReputationKey` | yes | yes | yes | 15 |
| `engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `engine/tick.ts#runTick` | yes | yes | yes | 9 |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |
| `engine/state/invariants-community.ts#assertCommunity` | yes | yes | yes | 3 |
| `tools/work-order-planning.ts#pricedSprayStandingMultiplier` | yes | yes | yes | 7 |
| `engine/run-config.ts#sprayStandingPricingEnabledFor` | yes | yes | yes | 3 |
| `engine/crop-interventions.ts#applySprayDriftComplaints` | yes | yes | yes | 7 |

Notes on caller coverage (no dead symbols among the chain):

- `waterSetbackGate` — one caller only (`tools/registry/community.ts:2007`, `get_drift_risk`); no
  enforcement caller (NC-H1).
- `pricedSprayStandingMultiplier` — called by `registry-work-orders.ts:848` (opt-in gate) and
  `:2488` (spray response echo); priced into `crop-operations.ts:947`.
- `applySprayDriftComplaints` — called from `crop-operations.ts:1298` (Night spray settlement) and
  `spray-ticket-terms.ts:322`.
- `recordCommunityReputation` — called by `community.ts:mirrorNeighbourReputation` (`:782`) and
  `tools/registry/community.ts:mirrorNeighbourStanding` (`:169`).
- `assertCommunity` — registered in `invariants.ts:193` and invoked by `assertStateInvariants`.

## Source files cited

- `src/farmbench/catalog/data/community/neighbours.json` — present
- `src/farmbench/catalog/schemas.ts` — present
- `src/farmbench/engine/community.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/scenario.ts` — present
- `src/farmbench/engine/water-rights.ts` — present
- `src/farmbench/engine/run-config.ts` — present
- `src/farmbench/engine/crop-interventions.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/manure-application.ts` — present
- `src/farmbench/engine/application-constraints.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-community.ts` — present
- `src/farmbench/engine/diversified-enterprises.ts` — present
- `src/farmbench/engine/coop-system.ts` — present
- `src/farmbench/engine/finance.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/community.ts` — present
- `src/farmbench/tools/registry/water.ts` — present
- `src/farmbench/tools/registry/manure.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/field-work-irrigation-gates.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/work-order-planning.ts` — present
- `src/farmbench/tools/work-order-label-checks.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` / `.json` — present
- `tests/unit/engine/enh-slice-17b.test.ts` — present (committed-artifact, not executed)
- `tests/unit/workerfixes-community.test.ts` — present (committed-artifact, not executed)

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/community-welfare.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Summary

- Anchors checked: 29
- Missing anchors: 0
- Unexported anchors among the chain: 0
- Zero-caller enforcement gaps: `waterSetbackGate` (read-only caller only) — reported as NC-H1
- lat.md references unresolved: 0
- Runtime probes: 0 (not authorized); all runtime claims marked not re-probed

---

# Implementation verification (2027-01-02)

Re-verification after implementing NC-H1, NC-M1, NC-M2, NC-M3, NC-M4, NC-M5 and NC-L1.
The original audit method above is preserved. Commands were run from the repo root against the
current shared tree.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/neighbour-creek-readiness.test.ts` | **pass** — 11 tests pass (new regression suite covering NC-H1, NC-M1, NC-M3, NC-M4, NC-M5) |
| `bun test tests/unit/engine/enh-slice-17b.test.ts` | **pass** — 12 tests pass (complaint mirror / wind-drift regressions) |
| `bun test tests/unit/agent-readiness-v6-neighbour-complaint-farmer.test.ts` | **pass** — 12 tests pass |
| `bun test tests/unit/engine/wind-drift-readiness.test.ts` | **pass** — 7 tests pass |
| `bun test tests/unit/workerfixes-community.test.ts` | 29 pass / 3 fail — the 3 failures are donate `NO_AUTHORITY` assertions caused by a concurrent worker's explicit `actingAs` requirement, outside this report's findings |
| `bun test tests/unit/engine/coop-call-default-debt.test.ts tests/unit/tools/wave-c-coop.test.ts` | 4 pass / 2 fail — buyer-settlement assertions from concurrent tree edits, unrelated to neighbour-creek |
| `bun test tests/unit/manure-fixes-gates.test.ts tests/unit/entity-readiness/land-river-bottom-80.test.ts` | 15 pass / 2 fail — `manure-fixes-gates` fails the livestock housing-cap invariant (dairy head 100 > 40) from a concurrent edit; `land-river-bottom-80` passes |
| `bun test tests/unit/water-fixes-setback-tile.test.ts` | environment-limited: init error in `scheduler/capacity.ts` (`FLOWER_CUT_CREW_SIZE`) from a concurrent edit |
| `bunx biome check <touched files>` | **0 errors** (14 pre-existing warnings in shared files) |
| `timeout 45 lat check` | exit 0 (validated `lat.md/community-welfare.md` wiki links after the NC-M2 documentation edit) |

## Implementation findings closed

- NC-H1: `spray_field` refuses inside the 30 m setback; manure and irrigation repeat-breach paths
  file a `runoff` neighbour complaint against the water body.
- NC-M1: `waterSetbackGate` uses the water-body catalog distance unless the field distance itself
  is inside the 30 m gate.
- NC-M2: water-body economics documented as NAV/conduct-only with opt-in spray pricing in
  `lat.md/community-welfare.md`.
- NC-M3: `get_reputation` resolves a bare neighbour id to the persisted row.
- NC-M4: `adjustNeighbourStanding` mirrors the applied delta; duplicate mirrors removed.
- NC-M5: observation neighbour rows publish `waterBody`.
- NC-L1: prompt note references `get_drift_risk`.

No new runtime provider probe was executed (not authorized in this environment); the new
regression tests exercise the handlers and engine paths directly.
