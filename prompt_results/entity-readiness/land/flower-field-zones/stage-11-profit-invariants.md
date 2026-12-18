# Stage 11 — Profit, invariants and repeatability

**Verdict: Not verifiable** for economics; **partial** for technical support (source-verified). No fixed-seed 365-day × 2-season dispatcher run was executed, so no zone-level margin or NAV delta is claimed.

## Gates

| Gate | Result |
|---|---|
| Exposed | `get_nav_breakdown`, `get_finance_status`, `get_inventory`, `flowerEnterpriseObservation` publish value/margin views. |
| Reachable | NAV read tools phase `'*'`; zoned growing lines require zoned stands. |
| Executed | `computeNav` consumes `zoneGrowingLines`; ledger postings from cut labour, cooling, packing and cull disposal are engine-owned. |
| Effective | Bunch lots carry value; florist settlement posts cash; per-zone costs exist as ledger postings. |
| Observable/recoverable | `flowerEnterpriseBudget` aggregates ledger-settled bunch revenue and per-crop cost stack with posting ids; margin/cull share disclosed. |
| Settled/durable | Invariants run on every validated tick and persisted read; snapshot hashes cover state/ledger/events. |
| Repeatable | Year rollover pin; second-season zone/cut state pinned in code but not run. |

## Evidence matrix

| Claim | Exact symbol | Class |
|---|---|---|
| Zone stands reach NAV | `zone-observability.ts#zoneGrowingLines` (151–250); `scoring.ts#computeNav` (1032) imports/calls it at 1927; totals reconcile to `computeNav` | source-verified |
| Per-zone cut labour posting | `crop-zone-commit.ts#settleZoneFlowerCutLabour` (698–724, 1257), `labor.ts#postFlowerCutLabour` | source-verified |
| Cooler/grading/cull cost stack | `flower-enterprise.ts#flowerEnterpriseBudget`, `#flowerEnterpriseObservation`, `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH` | source-verified |
| Ledger authority | `ledger.ts#postLedgerEntry`, `accountBalanceCents`, `assertLedgerBalanced`; cash equals `finance.cashCents` | source-verified |
| Tick settlement | `engine/tick.ts#runTick`, `scoring.ts#scoreFarmRun`, `state/nav.ts#navFor/#terminalNavCents` | source-verified |
| Invariants survive boundary | `state/invariants.ts#assertStateInvariants`, snapshot storage canonical hashing; zone cut-ledger gap FFZ-06 | source-verified |
| No profitability evidence | Reference artifacts are committed/dated; all published reference attempts are `profitable:false` per `lat.md/scoring.md`; no runtime probe performed | historical + committed-artifact |

## Reconciliation sketch (source-derived, not executed)

For each zone z with `cuts = 1..4`:
- `yield_bunches(z,cut) = round(zoneHarvestYieldPerAcre(stand).harvestedYieldPerAcre × zone.acres)` (`crop-zones.ts:1189–1219` + `harvest.ts:843`).
- `lot.value = round(referencePrice × (1 − dockRate) × valueFactor) − dockage` (`crop-zones.ts:1385–1390`), grade from the zone's persisted flower quality.
- Costs: per-zone cut labour (`postFlowerCutLabour`, scope `field:zone`), cooler nights/handling (`infrastructure-assets.ts#FLOWER_COOLER_BASE_ENERGY_CENTS_PER_DAY` / `#FLOWER_COOLER_BASE_HANDLING_CENTS_PER_DAY`, lines 386–387), packing and cull disposal (`flower-enterprise.ts#flowerEnterpriseBudget`).
- Field-level flower margin = sum of zone lot revenue − sum of zone costs (`flowerEnterpriseBudget` sums to ledger postings).
- NAV = `computeNav` holding basis; terminal forced basis via `forcedLiquidationNav`; zoned growing crops enter through `zoneGrowingLines`.

This arithmetic is *structural* — it proves the settlement seams exist; it does not prove a seeded run reaches a positive margin. No seed is shown profitable, and seed 1 profitability is explicitly not assumed.

## Complete trace

- **Public tool/action + schema:** read tools only for economics; no tool sets price, grade, cost or NAV.
- **Registration/availability:** observe/finance domain groups; `get_nav_breakdown` etc. phase `'*'`.
- **Handler/engine mutation:** sale handlers call `market-sale-paths.ts#sellSpotLot`/settlement; ledger postings update cash/inventory once per once-key.
- **Scheduler/Night:** Night systems post cooler energy, flower-quality decay and expiry notices; scheduler posts cut labour through completion.
- **Persisted state/invariants:** `assertStateInvariants` + snapshot hashes; no zone cut ledger validation (FFZ-06).
- **Observation/alert:** `flowerEnterpriseObservation`, NAV breakdown reconciliation rows with basis labels.
- **Ledger/NAV:** single-authority posting; dual-basis NAV; no double count of pledged lots.
- **Exact source symbols:** `scoring.ts#computeNav/#forcedLiquidationNav/#scoreFarmRun`, `zone-observability.ts#zoneGrowingLines`, `flower-enterprise.ts#flowerEnterpriseBudget`, `ledger.ts#postLedgerEntry`, `state/invariants.ts#assertStateInvariants`, `tick.ts#runTick`.
- **Evidence class:** source-verified for seams; economics not runtime-probed.
