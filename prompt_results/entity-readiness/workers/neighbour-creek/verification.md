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
