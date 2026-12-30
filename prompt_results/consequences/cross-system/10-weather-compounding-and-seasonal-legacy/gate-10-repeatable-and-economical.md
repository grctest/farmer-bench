# Gate 10 — Repeatable and economical

- **Verdict: Not verifiable (source-verified structurally).**
- **Evidence class:** source-verified for structure; **runtime-probed would be required** for the actual repeatability/economy claim.
- **Question:** does a multi-season run reach a terminal state without harness faults, with support cost separate from economic viability?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | `end_phase`, `advance_one_day`, `end_day`, `sleep` (bounded), `get_farm_status`, `get_nav_breakdown`. |
| Registration / availability predicate | Published per phase; sleep/advance clamped to horizon (`runner/dispatcher.ts#clampSleepToHorizon`). |
| Handler | `runner/dispatcher.ts#createSession`, `#invokeTool`, `#invokeBatch`; `facade.ts#endPhase`; `runner/results.ts`. |
| Engine mutation | `clock.ts#advancePhase` rolls year; all systems handle `yearIndex`/`day`. |
| Scheduler / Night caller | Fixed canonical system order per tick; 365×4 ticks per year. |
| Persisted state | Full `FarmState` survives; invariants validated by `assertStateInvariants` (source). |
| Observation / alert | Observation rebuilt per round; prompt budget bounds context. |
| Recovery action | As gate 7. |
| Buyer / disposal gate | As gate 8. |
| Ledger / NAV settlement | `scoring.ts#scoreFarmRun`, `#computeNav`, `#forcedLiquidationNav`. |
| Exact source symbols | `clock.ts#advancePhase`, `#clockAtTick`; `runner/dispatcher.ts#clampSleepToHorizon`, `#invokeTool`; `runner/results.ts` horizon bound (3650); `engine/state/invariants.ts#assertStateInvariants`. |
| Evidence class | **source-verified** for structure; **not verifiable** for a real terminal-state/repeatability outcome without a probe. |

## Structural support

- **Clock**: `clockAtTick` / `advancePhase` support arbitrary `yearIndex`; horizon validated in the dispatcher and results schema (3650 max), so a 730-day run is structurally admitted.
- **Determinism**: every weather/draw stream is seeded by `(seed, phase, yearIndex/day, stream)`; `stateHash` canonicalises state; no wall-clock or host randomness feeds the weather chain.
- **Terminal-state settlement**: `scoreFarmRun` produces both holding and forced-liquidation NAV; bankruptcy forces the liquidation basis.
- **Support-cost separation**: engagement retainer for campaigns (`DISASTER_CAMPAIGN_ARMING_COST_CENTS = 250,000`), emergency repair (`65,000`), frost protection (`18,000`), winterisation (`6,000`), tile repairs and incident response are all distinct ledger accounts (e.g. `professional_fees`, `repairs`) and separate from the economic valuation of yield/quality loss. There is no hidden oracle or free relief path.

## What cannot be concluded here

- No 365-day or 730-day run was executed. Whether a real run reaches a terminal state without harness faults (e.g. an invariant failure introduced by the F-02 duplicate campaign or any latent boundary issue) is **not verifiable**.
- Economic viability (whether the support spend is recoverable from yield) requires a fixed-seed probe; static code cannot establish the NAV outcome.
- This gate therefore records a **structural pass + Not verifiable outcome**, per the evidence contract.

