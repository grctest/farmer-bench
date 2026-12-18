# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable** (source-only; no fixed-seed 365-day run was executed, so economic viability and repeatable terminal-state success cannot be claimed).

## Trace

| Aspect | Current source | Evidence class |
|---|---|---|
| Public tool / action | `end_phase`, `end_day`, `reflect`, `advance_one_day` (dispatcher-owned clock); `get_nav_breakdown`, `get_observation`, `get_cash_flow_statement`, `get_balance_sheet`. | source-verified |
| Registration / availability | Clock tools preview only; dispatcher owns the transition (`registry/clock.ts`, `runner/dispatcher.ts#invokeToolCore` clamps sleeps to horizon). | source-verified |
| Handler / engine mutation | `engine/tick.ts#runTick` advances the phase and runs the canonical 16-system order; `finance-system.ts#createFinanceSystem` settles Night money; `scoring.ts#scoreFarmRun`, `state/nav.ts#navFor` mark NAV. | source-verified |
| Scheduler / Night caller | `machinery-system.ts#createMachinerySystem` wear/breakdown/lay-up/cold/maintenance/delivery passes; `scheduler/index.ts#createSchedulerSystem` runs work; `forage.ts#advanceForageNight` runs combustion/spoilage. | source-verified |
| Persisted state / invariants | `assertSummaryInvariants` every tick; `assertStateInvariants` on every validated tick and on post-invoke state from `dispatcher.ts` (line ~1620); `assertLedgerBalanced` on every state check. | source-verified |
| Ledger / NAV settlement | `postLedgerEntry` rejects unbalanced postings, appends monotonic `POST-` ids, supports once-keys; `scoreFarmRun` counts machinery (`Σ resaleValueCents`), inventory (hay/silage lots), receivables and liabilities. | source-verified |
| Observation / alert | `buildObservation` publishes cash runway, NAV, notices, deadlines and opportunities; terminal basis marks reported. | source-verified |

## Fix-seed persona (record, not run)

- **Seed:** none — source-only. **Ruleset:** standard. **Opening:** canonical `standard` (empty seed; no baler in the opening fleet). **Horizon:** 365 days / 1,460 ticks / 4 phases per day. **Persona:** own one baler, buy/lease with 7-day lead, pair a 75 hp tractor, wait for 20–30% alfalfa to cure to 15–18%, avoid/price wet baling, service/repair, lay up, sell/auction, recover blocks.
- No dispatcher probe, no `bun test`, no live model. Runtime success is **not re-probed**.

## Gate assessment

- **Exposed / reachable / executed / effective** ✅ (static) — all tools and systems needed to drive the persona are registered and source-wired; a fixed seed could be chosen.
- **Observable / settled / durable** ✅ (static) — observations, invariants, ledger once-keys and year-boundary stamps are present across tick/phase/year; `layUpThroughYearIndex = year+1`, lease expiry, auction terminal statuses persist across rollover.
- **Repeatable / economical** ⚠️ — a second-year repeat, a full 365-day terminal state, and profitability are **not verified**: no run was performed. Source arithmetic shows acquisition destroys NAV (BH-USED-NAV / BH-NEW-NAV-JUMP), which would drag any hay margin, but no reference or seed establishes baler profitability. Technical support and economic viability are reported separately: **technically supported, economically unproven**.

## Evidence matrix

| Claim | Source / class |
|---|---|
| Canonical tick order + invariants | `tick.ts#CANONICAL_SYSTEM_ORDER`, `#runTick` (source-verified) |
| Post-invoke invariants | `dispatcher.ts:1618–1625` (source-verified; prompt-resolved item) |
| Balanced ledger + once keys | `ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry` (source-verified) |
| NAV inputs | `scoring.ts#collectRawSums`, `#FORCED_LIQUIDATION_HAIRCUTS` (source-verified) |
| Year-boundary persistence | `machinery-system.ts#applyMachineLayUp` (`layUpThroughYearIndex`), lease expiry, auction statuses (source-verified) |
| 365-day horizon | `lat.md/season-workflows.md#SEASON_HORIZON_DAYS = 365`; `season/manager.ts` (committed design / source) |

**Not claimed:** no seed profitability, no harness-clean 365-day dispatch, no replayed double-post proof. Those require a runtime probe, which was skipped per operator instruction.

Back to the [pack index](README.md).
