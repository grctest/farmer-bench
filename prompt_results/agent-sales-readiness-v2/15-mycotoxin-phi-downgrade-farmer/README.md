# Mycotoxin-phi-downgrade farmer — agentic readiness audit (v2)

This folder audits whether an agent playing **one narrow sales/valuation strategy** — respect pre-harvest intervals, avoid holding wet grain, and verify that a downgrade or residue flag changes the grade, buyer acceptance and cash received — can run a 365-day season through FarmBench's public tool surface. The persona ignores general agronomy, machinery and home life: penalty-to-price transmission is the whole edge. This is an original v2 re-derivation from current source, not a copy of the v1 audit in `agent-sales-readiness/15-mycotoxin-phi-downgrade-farmer/`.

## Scope and method

- Grounded in `README.md` and the non-test docs, especially [[lat.md/compliance-trade#Food safety]], [[lat.md/crops#Yield and harvest]], [[lat.md/catalog-domains#Registers and realism data]], [[lat.md/events-markets#Markets and prices]], [[lat.md/marketing-channels#Elevator and freight]], [[lat.md/tool-catalog#Markets and logistics]], [[lat.md/validity-evidence#Baselines]].
- Opened every section-4 symbol and traced all callers: `mycotoxinRiskIndex`, `phiViolated`, `GRADE_DISCOUNTS`, `traceabilityComplete`, `residueTestOutcome`, `observe.ts#buildObservation` and the schema fallbacks, plus the lot-grading and sale-gate chains.
- No live model provider was invoked. The fixed-seed (`--seed 1`) probe failed three times with injected `EIO reading ...` errors (then a shell-level `Input/output error`), so no runtime value is invented; evidence is source-verified plus `docs/reference/scripted-year-baseline.json`. Probe unreproducibility is F-07.

## Verdict

**Partially ready.** The three penalty channels are live: PHI harvest sets `sample`, wet-holding pushes `mycotoxinRiskIndex` to `sample` at sale, the canonical `GRADE_DISCOUNTS` haircut reaches cash, and traceability/residue gates really reject sales with a fine and standing loss. The single most important remaining gap is that **`settledLotPriceCents` can bypass the sample haircut when a downgraded lot's booked per-unit value exceeds the market quote** (`premiumSignalled`), so a flagged lot is not guaranteed to pay less; there is also no pre-sale residue-test tool and no compliant-vs-wet cash counterfactual.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | PHI flags, wet-holding clocks and mycotoxin risk are observed with a `sell_spot` enabler. |
| 2. PHI breach | [stage-2-phi-breach.md](stage-2-phi-breach.md) | Harvest inside the interval sets `sample` plus a violation flag; zoned path blocks harvest earlier. |
| 3. Mycotoxin risk | [stage-3-mycotoxin-risk.md](stage-3-mycotoxin-risk.md) | **Fixed:** risk index has live callers and a reachable sample threshold inside the catalog window. |
| 4. Grade downgrade | [stage-4-grade-downgrade.md](stage-4-grade-downgrade.md) | `GRADE_DISCOUNTS['sample']=0.15` reaches cash, but premium-signalled book values can bypass it. |
| 5. Traceability | [stage-5-traceability.md](stage-5-traceability.md) | **Fixed:** `finishedGoodSaleBlock` is a hard gate returning `RESIDUE_REJECTED`. |
| 6. Residue test | [stage-6-residue-test.md](stage-6-residue-test.md) | Livestock sale rejects, fines and cuts buyer standing; no pre-sale test tool. |
| 7. Avoidance payoff | [stage-7-avoidance-payoff.md](stage-7-avoidance-payoff.md) | No compliant-vs-wet/PHI cash counterfactual; no seed profitable. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Penalties land in cash/standing in source; artifact prose drifts, no profit. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-07, resolved-since-v1 list and fix order. |

## Cross-cutting facts

- PHI chain: `phiViolated` detection at `src/farmbench/engine/crop-completion.ts:879-897` → `grade: 'sample'` at `:1115` and `phiViolated: true` at `:1148` → inspection lottery at `:1303`. The zoned path blocks harvest earlier and documents `phiViolated = false` (`src/farmbench/engine/crop-zones.ts:863-864`). [[lat.md/compliance-trade#Application label checks]]
- Mycotoxin chain: `mycotoxinRiskIndex` (`src/farmbench/engine/drying.ts:539-558`, threshold 50 at `:535-536`) has live callers in `src/farmbench/engine/bin-entry.ts:51`, `observe-views.ts:340`, `logistics.ts:1023` and `markets-tool-sell-spot.ts:386`; the last maps risk ≥ 50 to `effectiveGrade = 'sample'` (`:389-393`) into `settledLotPriceCents` (`:398-427`). [[lat.md/crops#Yield and harvest]]
- Wet-holding clock: `wetHoldingClockAtHarvest` (`src/farmbench/engine/drying.ts:580-612`) uses the catalog conservative minimum (`src/farmbench/tools/registry/storage.ts:1274`), and catalog windows reach 48 h (`src/farmbench/catalog/data/grain-handling.json:18-20`), at which 20% moisture × 20 °C × 48 h × 0.02 = 57.6 ≥ 50.
- Grade haircut authority: `GRADE_DISCOUNTS['sample'] = 0.15` (`src/farmbench/engine/market-sale-paths.ts:36`) → `qualityAdjustedPriceCents` (`:61-69`) → `settledLotPriceCents` (`:109-194`). `premiumSignalled` at `:164-179` can realize a book value above the graded quote. [[lat.md/enterprise-economics#Chains and sale paths]]
- Traceability/residue: `traceabilityComplete` (`src/farmbench/engine/food-safety.ts:182`) feeds `finishedGoodSaleBlock` (`:213-224`), a hard gate in `src/farmbench/tools/registry/markets.ts:135-145`; `residueTestOutcome` (`:101-135`) is called at `src/farmbench/tools/livestock/registry-livestock-sales.ts:362` and rejects, fines and reduces `counterpartyStanding['livestock_buyer']` by 10 (`:374-435`). [[lat.md/compliance-trade#Food safety]]
- Artifact: `docs/reference/scripted-year-baseline.json` records `grade_moisture_settlement` `profitCents: -6309` and seeds −470,673 / +883,993 / +1,511,275, while `README.md:3` quotes other figures. [[lat.md/validity-evidence#Baselines]]
