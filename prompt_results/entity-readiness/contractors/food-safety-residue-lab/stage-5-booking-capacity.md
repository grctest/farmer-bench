# Stage 5: Booking, idempotency and capacity

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `run_residue_test` with `lotId` as the idempotency key. |
| Exported schema | `lotId` required; `testKind` enum; `sampleId` optional. |
| Registration / availability | One entry (order 63.71); no lab-capacity tool exists. |
| Handler / dispatcher | `runResidueTest:109-127` returns the persisted result with `alreadyTested:true`, `feeCents:0`, `feePosted:false` on replay; no second charge or stacked result. |
| Engine mutation | `withPersistedResidueResults` replaces the lot's result; withdrawal/discard clocks advance by integer ticks via `runTick`. |
| Scheduler / Night caller | No queued lab work; the screen is synchronous, so no capacity path exists to invent a limit. |
| Persisted state / invariants | One `residueTestResult` per lot; `residueFinePosted` per lot/year; invariants validated. |
| Observation / alert | `alreadyTested` and `feePosted` flags inform the caller. |
| Ledger / NAV settlement | Fee posts only on the first screen (:145-167); fine guarded by year-key marker. |
| Exact source symbols | `food-safety-residue-lab.ts#runResidueTest:109-167`; `food-safety.ts#withPersistedResidueResults`. |

## Stage-specific reality

Tests are idempotent by lot: replaying returns the persisted result without charging again or stacking results. Withdrawal days and discard hours are integer tick quantities advanced by `runTick`. There is no invented capacity gate — the test is synchronous. The flip side is L-3: with no pending request there is nothing to cancel.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Replay is idempotent by lot, no double charge | `food-safety-residue-lab.ts:109-127,145` | source-verified | full |
| Integer clocks advance on tick | `tick.ts#runTick:80` | source-verified | full |
| No capacity limit exists | absence of capacity tool in lab registry | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage (L-3 is recorded at stage 8).

## Stage verdict

Idempotent and capacity-free; repeat tests neither stack results nor double-charge.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No High or Critical finding remains open; only Low drift. Post-remediation context: H-1 — `runResidueTest` uses `food-safety.ts#matchingWithdrawalActive` and `#residueTestOutcome`, persisting a fine. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/food-safety.ts#residueTestOutcome`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
