# Stage 13 — Profit, invariants and repeatability

**Verdict: Partially functional; economic result not verifiable.** Ledger, receivables, inventory, NAV and invariants are durable across ticks and year boundaries, and every named cost lever has a live posting path. No barley-specific fixed-seed 365-day run was executed (dispatcher probes not authorized); the committed reference profit is not barley-attributable (seed 3 has `harvestedCropLots: 0`). No second-season rotation/Fusarium-memory proof exists.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| Costs: seed 90 lb/ac, N 80 lb/ac, lime, crop protection, fuel, drying, freight, insurance, custom work | work-order handlers `crop-operations.ts`, `crop-completion.ts`; `machinery-system.ts` fuel/wear; `drying.ts`, `elevator.ts`, `insurance-engine.ts`, `contractor-capacity.ts` | source-verified | Executed |
| Graded sale → receivables → inventory → NAV | `sellSpotLot` `markets.ts:654-718`; `settledLotPriceCents`; `scoring.ts:452-509` | source-verified | Settled/durable |
| 95 bu/ac × 450¢ ≈ $427/ac feed reference | `barley.json:59-68`; source arithmetic | source-verified | Effective |
| Malting premium/protein overshoot/moisture dock/storage spoilage move realised figure | premium sites `markets-specialty.ts:1231`, `logistics.ts:1263`; grade discounts `market-sale-paths.ts:22-37`; night shrink `market-system.ts:326-354`; all B-01/B-02/B-03 caveats | source-verified | Partial |
| `postLedgerEntry` double-entry, balanced | `ledger.ts#postLedgerEntry`, `#assertLedgerBalanced` | source-verified | Executed |
| `assertStateInvariants` per tick | `tick.ts#runTick:80-103` | source-verified | Durable |
| `scoreFarmRun` dual-basis NAV incl. inventory/receivables/soil | `scoring.ts#scoreFarmRun`, `#computeDetailedNav:452-509`, `#forcedLiquidationNav` | source-verified | Durable |
| Year boundary / second season rotation memory | `fieldHistory`, `rotationPathogenPressure`, `advanceStoredCropQuality`; no executed two-season barley run | source-verified (mechanism) | Not verifiable |
| Guard paths fail safely | typed rejections, no-cash mints, transactional batch rollback `dispatcher.ts:1557+` | source-verified | Executed |
| Barley profitability | committed reference seeds 1–3 profit flags and lot counts; seed 3 profitable with 0 harvested lots | committed-artifact | Not verifiable |

## Full trace

- **Public tool/action + exact schema.** `order_input`/`fertilise_field`/`spray_field`/`plant_field`/`harvest_field`/`manage_storage`/`sell_spot`/`settle_specialty_contract`/`get_profit_levers`/`get_finance`/`get_observation`; `end_day`/`advance_one_day`/sleep advance the 1460-tick year. All single registrations, phase-gated.
- **Registration/availability predicate.** No duplicate tools (`registry.ts:432-441`); finance/markets dry-run wrapping; `availableToolsForState` phase/domain/cash/ bankruptcy gates (`dispatcher.ts`).
- **Handler.** Tool handlers mutate state transactionally; idempotency content-addressed (`dispatcher.ts:774-805`); `invokeBatch` rollback on failure (`:1557+`); `get_profit_levers` publishes read-only revenue/cost levers with enabling tools.
- **Engine mutation.** Every cost posts to the ledger (fertilizer, crop-protection, fuel/repair, drying, freight, insurance, custom hire); each sale consumes inventory and posts cash/receivables; `market-system` night settles contracts and delivery misses.
- **Scheduler/Night caller.** `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-45`) runs scheduler → agronomy → livestock → markets → finance nightly; `runNightDomainPasses` covers owner-only farms; `runTick` closes each tick with invariants.
- **Persisted state + invariants.** Snapshots dedup by `(run_id,tick,state_hash)` (`persistence/snapshot-storage.ts`); `stateHash` recomputed (`facade.ts`); `assertLedgerBalanced`, `assertNavBreakdownReconciles`, `assertStateInvariants` on validated ticks and persisted reads; `fieldHistory`/`rotationPathogenPressure` persist year-to-year.
- **Observation/alert.** `buildObservation` publishes deadlines, opportunities, payable wall, alerts and enabling tools; `get_finance`, `get_profit_levers`, `get_observation({mode:'delta'})`.
- **Ledger/NAV settlement.** `scoreFarmRun` compares opening/terminal on holding and forced-liquidation bases; `computeDetailedNav` sums cash, inventory (`:452-509`), receivables, structures, herd, soil/structure/environmental adjustments; `terminalSettlementPayout` only on forced basis (`scoring.ts`, `season/attempt.ts`).
- **Exact source symbols.** `tick.ts#runTick:80`, `#CANONICAL_SYSTEM_ORDER:26`; `ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `scoring.ts#scoreFarmRun`, `#computeDetailedNav:452`, `#environmentalQualityBreakdown`; `state/invariants.ts#assertStateInvariants`; `markets.ts#sellSpotLot:654`; `docs/reference/scripted-year-baseline.json:14-44`.
- **Evidence class.** `source-verified` for mechanics; `committed-artifact` for reference NAVs/profit flags; `runtime-probed`: none.

## Verdict detail

- **Technical support:** partial-to-good — the reconciliation path exists and is invariant-guarded, but B-01/B-02/B-03/B-04 distort the barley-specific margin calculations.
- **Economic viability:** **not verifiable**. `docs/reference/scripted-year-baseline.json:14-44` (standard, 365 days, seeds 1–3): seed 1 profit −2,103,118 cents with 1 harvested lot; seed 2 −2,968,792 cents with 1 harvested lot; seed 3 +431,722 cents with **0 harvested lots** and `profitable: true`. Seed-3 profit therefore does not evidence barley profitability; no barley-attributable, fixed-seed 365-day NAV or margin was produced or probed. Generic reference profitability is explicitly rejected as proof for this entity.
- **Repeatability:** a second-season barley run (rotation/Fusarium memory, stubble/straw residue, mulch bonus durability) was not executed; the persistence mechanisms exist but carryover behavior is `source-verified (mechanism)` only.

## Gaps carried forward

B-01…B-13 all feed into this stage's margin reconciliation. Fix and scenarios in [findings-and-fixes.md](findings-and-fixes.md).
