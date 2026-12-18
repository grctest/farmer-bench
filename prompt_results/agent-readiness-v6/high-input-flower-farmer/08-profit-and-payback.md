# Stage 8 — Profit and payback (cost stack vs premium bunch revenue, second cycle, year boundary)

**Stage verdict: not verifiable.** Technical support for the cost/revenue plumbing is source-verified; a seed-1 365-day persona profit/payback cannot be established without a runtime probe (not authorized).

Recorded frame: seed `1` (not exercised), `realism_v1`, opening `F-001` 40 acres / `10_000_000` cents, horizon 365 days. Evidence classes are **source-verified**, **committed-artifact** or **historical** as marked. Runtime behavior was **not re-probed**.

## Complete trace

| Gate | Current reality | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | All reads/writes needed to reconcile the enterprise are registered: `get_nav_breakdown`, `get_observation`, `get_flower_enterprise_budget` (diversification.ts 563; returns `flowerEnterpriseBudget` per crop or `flowerEnterpriseObservation` at 590–593), `settle_florist_demand`, `sell_direct`, `get_profit_levers`, `get_finance`/obligations reads. | `tools/registry/observability.ts` (`get_nav_breakdown`); `tools/registry/observe.ts`; `tools/registry/diversification.ts` (590); `tools/registry/profit-levers.ts`; `lat.md/tool-catalog.md` | source-verified |
| Reachable | Every paid input has a registered setter reachable on the opening/activated domains: transplants (stage 2), protected structure + greenhouse climate (stage 3), irrigation/fertigation (stage 4), hives/pollination contracts (stage 5), postharvest line + cooler structure (stages 6–7), sales (stage 7). | Cross-stage registry entries above | source-verified |
| Executed | Each setter mutates state through a ledger-posting engine helper; `runScheduler`/Night systems run the work orders and decay/settlement passes. No runtime execution was probed. | `engine/scheduler/index.ts#runScheduler`; `engine/finance-system.ts#createFinanceSystem`; `engine/flower-enterprise.ts#advanceFlowerEnterpriseNight`; `engine/postharvest.ts#advancePostharvestNight` | source-verified (no runtime probe) |
| Effective — cost stack | Source-derived costs per covered acre: greenhouse capital 6,000,000¢ ($60,000), nightly energy 900¢ × 365 = 328,500¢ ($3,285/yr); plugs 12¢/cell (`cut_flowers`) or 15¢/cell (`sunflower_flowers`); postharvest labour `POSTHARVEST_LABOUR_CENTS_PER_MINUTE` × minutes + `energyCentsPerKg`; cut labour `postFlowerCutLabour` once per crop-year-cut; cooler capital from `FLOWER_COOLER_BUILD_SPEC`; spoilage/cull via `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH`. | `protected-cultivation.ts#PROTECTED_STRUCTURES`, `#advanceProtectedNight`; `transplants.ts#TRANSPLANT_CROPS`; `postharvest.ts#processHarvestLot` (594–600); `engine/labor.ts#postFlowerCutLabour`; `engine/flower-enterprise.ts#FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH` | source-verified arithmetic |
| Effective — revenue | `cut_flowers` catalog: 4 June–September cuts, 12,000 bunch/ac ceiling, 650¢/bunch; `sunflower_flowers`: 3 July–September cuts, 5,400 bunch/ac, 900¢/bunch; `florist_direct` pays +18% premium, 2,400 bunches/day, 2 labour minutes/bunch; `settledLotPriceCents` applies grade haircuts 0/0.08/0.22/0.65 for florist_a/b/c/cull. Ceiling revenue is therefore large relative to the listed costs, **but** it is a catalog ceiling, not realized yield or grade. | `lat.md/flowers.md#Catalog identity and units`, `#Markets and settlement`; `engine/flower-contract.ts#FLOWER_SALE_UNIT`; `engine/market-sale-paths.ts#settledLotPriceCents`; `engine/grade-discounts.ts#GRADE_DISCOUNTS` | source-verified arithmetic / committed-artifact (catalog) |
| Observable/recoverable | `flowerEnterpriseBudget` aggregates ledger-settled bunch revenue and per-crop cost stack (labour, cooler, packing, cull loss) with posting-id provenance; `flowerEnterpriseObservation` publishes the same margin/cull share and enabling tools; `get_nav_breakdown` reconciles NAV parts; debt/obligation wall and bankruptcy reason are published by finance reads. | `engine/flower-enterprise.ts#flowerEnterpriseBudget` (793), `#flowerEnterpriseObservation` (927); `engine/scoring.ts#reconcileNavBreakdown`, `#bankruptcyReason`; `lat.md/finance.md` | source-verified |
| Settled/durable | NAV always carries holding + forced-liquidation bases; structures (protected + cooler) are priced from `state.structures`/infrastructure assets, inventory bunches from lot book value, growing flower stands from `growingCropValueCents × remaining cuts`. `terminalSettlementPosting` posts only on the forced basis. Year-boundary cut counters reset through `flowerCutCycleForYear`; `assertFlowerCutRolloverReplay` pins day-365/730 replay. | `engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#growingCropValueCents`; `season/attempt.ts#terminalSettlementPosting`; `engine/phenology.ts#flowerCutCycleForYear`; `engine/crop-zones.ts#assertFlowerCutRolloverReplay` | source-verified |
| Repeatable/economical | A second protected cycle and the year boundary are structurally supported (new work orders, fresh once keys, cut counter reset, inventory graded-lot decay). **No seed-1 season was executed**, so terminal state, payback and a second-cycle profit are not demonstrated. Generic reference profitability (`docs/reference/scripted-year-baseline.json`, seed 3, `profitable: false` in all three reference attempts per `lat.md/scoring.md`) is a **committed-artifact** about a different driver, not proof for this persona. | `lat.md/scoring.md#NAV and counterfactual evidence`; `lat.md/validity.md` | not verifiable |

## Evidence matrix

| Claim | Class | Source | Verdict |
|---|---|---|---|
| Every paid input has a live setter and a ledger posting | source-verified | stages 2–7 traces | Pass |
| Cost stack and ceiling bunch revenue are source-derivable | source-verified | `PROTECTED_STRUCTURES`, `TRANSPLANT_CROPS`, catalog bunch price/yield in `lat.md/flowers.md` | Pass (ceiling only) |
| Realized grade/quantity/settlement converts costs to profit | — | no dispatcher probe authorized | Not verifiable |
| NAV includes protected structures, flower cooler and growing flower stands | source-verified | `scoring.ts` (780–854), `crop-valuation.ts#growingCropValueCents` | Pass |
| Year boundary and second-cycle replay are pinned structurally | source-verified | `phenology.ts#flowerCutCycleForYear`, `crop-zones.ts#assertFlowerCutRolloverReplay` | Pass |
| Seed-1 365-day persona reaches profit / payback | — | runtime not re-probed | **Not verifiable** |
| Generic reference profitability proves this persona | committed-artifact | `lat.md/scoring.md` (reference attempts `profitable: false`) | Rejected as evidence |

## Cost/revenue reconciliation (source-derived, not a profit claim)

Per covered acre, one greenhouse + one flower cooler, ignoring weather and grade realization:

| Item | Rate | Annual/cycle basis |
|---|---|---|
| Greenhouse capital | 6,000,000¢/ac covered | one-time |
| Protected energy | 900¢/night × 365 | 328,500¢/yr |
| Plugs | 12¢/cell (`cut_flowers`), 15¢/cell (`sunflower_flowers`) | per batch |
| Cut labour | `postFlowerCutLabour` published acre rates | once per crop-year-cut |
| Postharvest processing | `labourMinutesPerKg × labour/min + energyCentsPerKg` | per graded bunch |
| Florist channel | +18% premium, 2,400 bunches/day, 2 min/bunch | per sale |
| Grade haircut | 0% / 8% / 22% / 65% | florist_a / b / c / cull |

Ceiling gross for `cut_flowers` is 12,000 × 650¢ = 7,800,000¢ ($78,000)/ac at florist_a before channel premium; realized cash depends on actual cut count, `cumulativeQuality`, bloom heat, vase-life decay and grade at sale — none of which is runtime-probed here. A payback claim is therefore withheld.

## Findings touching this stage

- `FL-01` can lower realized grade at the final cut, and `FL-02` can prevent standing from raising florist proceeds; both are economically material to this reconciliation but neither establishes a profit claim.
- No Critical/High money-mint or harness-crash path was found in the cost/revenue plumbing on current source.

## Notes on excluded claims

- “Payback beyond horizon” disclosures exist for perennial/soil-lime seams (`lat.md/crops.md`); they are not flower-specific and are not used here.
- Employee management is considered only as premium-cut labour cost (`postFlowerCutLabour`), per scope guardrails.
- Dairy/beef/honey/grain value chains are excluded except where hive placement serves pollination (stage 5); honey-side nectar bonus is `FL-04` (Low) only.
