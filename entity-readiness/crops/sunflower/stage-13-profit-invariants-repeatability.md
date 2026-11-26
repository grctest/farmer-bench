# Stage 13 — Profit, invariants and repeatability (`sunflower`)

**Stage verdict: Partially functional (technical) / Not verifiable (economic).**
The bookkeeping and invariant machinery is live and unit-consistent for
pounds, but no authorized fixed-seed season was re-probed, and two unit gaps
let a sunflower lot avoid costs that bushel oilseeds pay.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Input cost stack (seed 22k/ac, N 50 lb/ac, P/K, lime, protection, 143 L/ha) | `sunflower.json:33-43,108`; `catalog/economics.ts:89-137`; `input-market.ts#seedOrderDepositCents`, `#macroAdjustedUnitPriceCents`; `soil.ts#applyLime` | source-verified | Effective | pass |
| Hired hive cost + yield boost ROI path | `bees.ts:457-473` sensitivity 0.7; `agronomy.ts:722-733`; `crop-completion.ts:1129-1147`; `remediation-state.md:39` booking-fee settlement (`apiary-booking-fee.ts`) | source-verified | Effective | pass (mechanism), ROI not measured |
| Fuel / drying / freight / insurance / custom work | scheduler fuel+wear (`scheduler/index.ts#runScheduler`); `drying.ts#estimateDrying`; `logistics.ts#rankHaulDestinations`; `insurance-engine.ts`; `contractor-capacity.ts#bookContractor` | source-verified | Effective | pass (drying cost not incurred by sunflower — SF-02) |
| Graded 25¢/lb sale, receivables, inventory, NAV | `crop-completion.ts:1183`; `settledLotPriceCents` `market-sale-paths.ts:108`; `markets.ts:654+`; `scoring.ts#scoreFarmRun`, `#computeDetailedNav` | source-verified | Settled | pass |
| Invariants survive tick/phase/year boundary | `tick.ts#runTick` checks invariants each tick; `state/invariants.ts`; `facade.ts#stateHash` recompute; snapshot dedupe (`snapshot-storage.ts#writeSnapshotImpl`) | source-verified | Durable | pass |
| Scoring includes crop assets/liabilities | `scoring.ts#computeDetailedNav`, `#navAssetTotalCents`, `#reconcileNavBreakdown`; growing crop via `crop-valuation.ts#growingCropValueCents` with single haircut authority | source-verified | Settled | pass |
| Second-season durability of rotation 2 / stubble / residue | `field-history.ts#rotationAcceptance`, `#mergeFieldZoneHistoriesToField`; `crop-quality.ts:525-541` interval 2, `:359` pressure; `crop-completion.ts:334-353` residue; stubble flag `sunflower.json:74` | source-verified | Repeatable | partial — SF-08 (shared pathogen absent) |
| Guard paths fail safely | late planting (`timing-curves.ts:782/795`), untrafficable field (`soil.ts:630`, `trafficOverride` priced), broken combine (`machinery.ts#machineGrounded`, paused-order alerts), damp self-heating bin (**unreachable for sunflower** — SF-01) | source-verified | Recoverable | partial |
| Fixed-seed 365-day run reaches terminal state without harness faults | no dispatcher probe authorized; committed reference is generic, not sunflower-specific | not re-probed / committed-artifact | Repeatable | **not verifiable** |
| Technical support vs economic viability | mechanism source-verified; profitability not measured for this crop; generic reference seeds 1–3 = −2,103,118 / −2,968,792 / +431,722 cents (`README.md:3`), only seed 3 profitable | source-verified + committed-artifact | Economic | **not verifiable** |

## Full trace

- **Public tool/action + exact schema.** Whole season through `plant_field`,
  `fertilise_field`, `spray_field`, `manage_bees`, `harvest_field`,
  `store_grain` (fails for sunflower — SF-01), `sell_spot`,
  `end_phase`/`end_day`/`sleep`, observation tools. Required-alternative
  schemas at `registry.ts:259-313`; `advance_one_day`/`sleep` bounded by
  `phase-controller.ts#parseSleepRequest` and `MAX_END_DAY_TRANSITIONS`.
- **Registration / availability.** `TOOL_REGISTRY` `registry.ts:380-429`;
  uniqueness `:432-441`; `availableToolsForState` `:498-517`; phase gating
  `:452-468`; horizon guard in `dispatcher.ts:1195-1219` (`LIMIT_REACHED`) and
  bankruptcy gate in `invokeTool`.
- **validateToolArgs / normalizeToolArgKeys.** `dispatcher.ts:1169/1387`;
  idempotency via `callId` + content hash of name/args/phase/round
  (`lat.md/tools.md:17`); `invokeBatch` transactional rollback.
- **invokeTool → handler.** `dispatcher.ts:798/881`; each crop tool's handler
  as traced in stages 1–12; ledger postings through
  `engine/ledger.ts#postLedgerEntry`.
- **Engine mutation.** Field/stand/soil/lot state per previous stages; cash,
  receivables and NAV derived from the same ledger; no caller-supplied price
  reaches settlement.
- **Scheduler / Night caller.** `tick.ts#runTick` canonical order from clock
  through climate, scheduler, agronomy, livestock, markets, finance, reporting
  (`lat.md/simulation.md:17`); 1,460 ticks/year (`lat.md/agent-readiness.md:113`).
- **Persisted state + invariants.** `FarmState` canonical projection;
  `stateHash` recomputed in `facade.ts`; snapshot `(run_id,tick,state_hash)`
  dedupe; `assertStateInvariants` on every tick and persisted read
  (`lat.md/code-quality-improvements.md:11`).
- **Observation / alert.** `buildObservation` projects fields, work orders,
  alerts, deadlines, payable wall, opportunities and enabling tools; bounded
  opportunity slice and notice cap; terminal-basis NAV
  (`lat.md/tools.md:22-24`).
- **Ledger / NAV settlement.** `ledger.ts#postLedgerEntry`,
  `#assertLedgerBalanced`; `scoring.ts#scoreFarmRun` on policy basis with both
  holding and forced-liquidation marks; `terminalSettlementPayout` only for
  forced liquidation (`lat.md/scoring.md:19`).
- **Evidence class.** Source-verified for mechanics; committed-artifact for
  the generic reference figures; no runtime success claimed.

## Notable gaps

- **SF-01 / SF-02 (Critical/High):** the economic comparison is biased — a
  sunflower lot never pays bin shrink, spoilage or elevator drying/shrink
  costs that a bushel oilseed would pay, so a source-derived "profitability"
  would overstate net return.
- **SF-08 (Medium):** multi-year durability of the shared Sclerotinia pressure
  cannot be tested because no such state exists.
- **Economics verdict rationale:** generic reference profitability does not
  establish `sunflower` profitability, and no fixed-seed sunflower season was
  run; therefore economic viability is **Not verifiable**, separate from the
  technical-support verdict.
