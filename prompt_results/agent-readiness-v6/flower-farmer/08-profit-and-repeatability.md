# Stage 8 — Profit and repeatability

**Audit config (all rows below):** seed `1` (recorded, **not executed**), ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks. Runtime behavior **not re-probed**.

**Stage verdict: Partially functional.** The engine can reconcile seed/plugs, cut labour, cooler, packing, cull loss and bunch revenue into a state-derived budget, and invariants/snapshot seams survive a tick, phase and year boundary. What is missing: a separate flower NAV line (FF-05, still open), the cash-realizability of the headline premiums (FF-07), and a provider schema that lets the agent drive the sale (FF-06). A second cycle and year rollover are statically supported; economic viability is **not established**.

## Evidence matrix

| Claim | Public tool / action | Registration & availability | Handler / engine mutation | Ledger / NAV settlement | Source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- |
| Per-crop cost/revenue reconciliation | `get_flower_enterprise_budget` | phase `*`, domain `markets`, single entry order 136.5 | `flowerEnterpriseBudget`: revenue from `crop_sales` postings; labour from persisted cut postings + ledger; cooler from cooler pool allocated by bunch activity; packing from batches; cull loss from `losses` postings; each with provenance ids | margin = revenue − cost; total = sum of crops | `tools/registry/diversification.ts:560-596`; `engine/flower-enterprise.ts#flowerEnterpriseBudget` (793-925) | source-verified |
| Ledger single posting / cash truth | `postLedgerEntry` callers | all settlement sites | sale posts `cash`/`crop_sales` once; labour posts `labor`/wage liability; disposal posts `losses`/`cash`; `finance.cashCents = accountBalanceCents(ledger,'cash')` | ledger balanced once per event | `engine/ledger.ts#postLedgerEntry` (150), `#accountBalanceCents`; `engine/scoring.ts#scoreFarmRun` (1291) | source-verified |
| NAV buckets | `get_observation`, score | — | `NavBreakdown` has `inventory` and `growingCrops`; flower lots ride `inventory`; flower stands ride `growingCrops` via `growingCropValueCents` × remaining cuts | no flower-specific bucket | `engine/scoring.ts#NavBreakdown` (63), `#computeNav` (1032), `#NAV_BUCKET_BASES` (122), `#NAV_BUCKET_PRODUCERS` (193); `engine/state/nav.ts#detailedNavSync` (84); `engine/crop-valuation.ts#growingCropValueCents` | source-verified → **FF-05** |
| Invariants across tick/phase/year | `assertStateInvariants` | called on state transitions | `assertHistoryAndGradedLots` validates graded stamps; flower cut ledgers, demand settlement keys and cut postings validated | — | `engine/state/invariants.ts#assertStateInvariants` (127, 1141-1174); `engine/state/invariants-extra.ts#assertHistoryAndGradedLots` (2318, 3215-3275) | source-verified |
| Year rollover durability | Night / `end_day` | — | `flowerCutCycleForYear` resets cuts; `flowerDemandRolloverSnapshot` pins keys/cull; `assertFlowerCutRolloverReplay` pins day-365/730 replay | settlement keys keyed by `${year}:${crop}:${day}` | `engine/phenology.ts#flowerCutCycleForYear` (381); `engine/flower-enterprise.ts#flowerDemandRolloverSnapshot` (765); `engine/crop-zones.ts#assertFlowerCutRolloverReplay` (1148) | source-verified |
| Second planting-to-sale cycle | stages 2–7 repeated | same registrations | new seed/plug order + new work orders + new lots + new settlement day keys | cash/inventory/NAV re-enter the same seams | `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `engine/flower-enterprise.ts#settleFloristDemand` | source-verified |
| Guard paths fail safely | sale/harvest refusals | — | no-cooler queues the work order with stand intact; cull cannot mint florist revenue; caller price/grade ignored; exhaustion/window closure rejected at completion | no destructive mutation on refusal | `engine/crop-completion.ts:1459-1492`; `engine/flower-enterprise.ts:523-537`; `tools/registry/market-channels.ts` refusal branches | source-verified |

## Complete trace

- **Exposed:** `get_flower_enterprise_budget` is the dedicated read; `get_profit_levers`/`get_observation` provide generic levers and the flower observation view. No flower NAV tool exists (FF-05).
- **Reachable:** the budget read needs no prerequisite; observation includes `flowerEnterpriseView`. The sale path remains unreachable by a schema-conforming provider (FF-06).
- **Executed:** all cost/revenue lines are read from persisted postings/state by `flowerEnterpriseBudget`; `coolerCostCents` sums only cooler construction/operating ledger entries; `allocateCents` deterministically splits the shared cooler pool across the two flower crops by bunch activity so rows sum to the posted total.
- **Effective:** the published `marginCents = revenueCents − costCents` is state-derived and each line carries `ledgerPostingIds`/`labourPostingKeys`. `flowerEnterpriseObservation` totals equal the sum of per-crop stacks.
- **Observable/recoverable:** the budget publishes revenue/cost provenance, `cutCount`, `bunchesOnHand`, `cullBunches`, `cullSharePct`, demand headroom and `gradeLadder`; Night notices for expiry and settlement are id-keyed and mirrored to the deadline wall (`flower-enterprise.ts#advanceFlowerEnterpriseNight` 980, `value-added-processing.ts#recordNightNotice`).
- **Settled/durable:** ledger posts once; `scoreFarmRun` scores opening and terminal NAV with identical components; invariants reject duplicate/ill-shaped flower state; rollover snapshots pin season-boundary truth.
- **Repeatable:** a second cycle is the same tool sequence with new orders/lots/day-keys; guard paths fail safe (queued orders, non-destructive refusals).

## Economic result (separate from technical support)

**Not established.** Source-only audit; no fixed-seed 365-day run was executed and no committed artifact proves persona profitability. Source-derived arithmetic:

- `cut_flowers`: 12,000 bunch/ac ceiling, 650c/bunch, four cuts; `sunflower_flowers`: 5,400 bunch/ac, 900c/bunch, three cuts. All flower catalog provenance is `estimate`/`low` (committed JSON).
- Realized yield is `biologicalYield × quality.quantityFactor × field.acres`, so the ceiling is rarely attained; value per bunch is `base_price × quality.valueFactor × flowerCutHoursValueFactor` (both factors ≤ 1).
- Costs are live: 400,000c cooler capital + nightly operating memo, per-cut hand labour at published acre rates (2500 stems/hour), cut gloves, packing labour/energy (12 min/kg, 2c/kg on the grading bench), 25c/bunch cull disposal, and a 350,000c grading line.
- FF-07 proves the advertised 18% florist and 15% grading premiums do not raise cash on raw/gr-graded bunch lots; the premium is posted to `other_income`/`inventory` but sale payable is capped at booked value.
- The generic committed baseline (`docs/reference/scripted-year-baseline.json`, dated artifact) is the reference farm, not this persona, and reports `profitable: false` with `harvestedCropLots: 0` on seeds 1/2/3.

Only an authorized fixed-seed run can establish the season margin; this report does not claim one.

## Fix pointer

See **FF-05**, **FF-06**, **FF-07** in `findings-and-fixes.md`.
