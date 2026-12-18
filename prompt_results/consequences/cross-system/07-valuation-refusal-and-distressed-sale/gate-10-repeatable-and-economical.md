# Gate 10 - Repeatable and economical

**Verdict: PASS (source-derived)** - technical repeatability only; the economic result is reported separately and is not a pass.

**Evidence class: source-verified structure; committed-artifact for published baseline numbers; no runtime probe**

Run identity: seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days; second-season claims on 730 days.

## Trace tuple

| Requirement | Record |
|---|---|
| Public tool/action and schema | `end_phase`, `end_day`, `advance_one_day` from `src/farmbench/tools/registry/clock.ts#clockToolEntries`; registry schema via `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration / availability | phase index `#toolsForPhase`; reflection window admits only memory, `end_day`, `reflect` and read-only tools (`src/farmbench/tools/registry.ts#availableToolsForState`) |
| Handler | clock handlers are previews; `src/farmbench/runner/dispatcher.ts#invokeToolCore` owns the transition |
| Engine mutation | `src/farmbench/engine/facade.ts#endPhase` -> `src/farmbench/engine/tick.ts#runTick` |
| Scheduler / Night caller | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#assertSameSystemSet` |
| Persisted state | canonical `FarmState` + hash; offending state is never committed |
| Observation / alert | `src/farmbench/engine/observe.ts#buildObservation`; `lockedUntilPhase` on three-strike locks |
| Recovery | bounded sleep `wake_in_days` 1..30, `MAX_END_DAY_TRANSITIONS` = 5, `clampSleepToHorizon` |
| Buyer / disposal gate | same gates as gate 8; repeat season does not weaken them |
| Ledger / NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |
| Exact source symbol | `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears`; `src/farmbench/core/rng.ts#uniform`; `src/farmbench/core/canonical.ts#canonicalHash` |
| Evidence class | source-verified; published numbers committed-artifact |

## Gate checks

- **A second season reaches a terminal state without harness faults.** `runDispatcherNoopYears` requests `years * 1460` steps (four phases x 365 days), stops early only on bankruptcy (`src/farmbench/engine/scoring.ts#bankruptcyReason`), and returns `finalHash`/`navCents`. `MAX_END_DAY_TRANSITIONS` bounds a stuck clock, so a sleep loop cannot run forever. Bankruptcy is a terminal outcome, not a crash.
- **Determinism.** Every draw is `(seed, stream, day, phase, index)`-addressed through `src/farmbench/core/rng.ts#uniform`; canonical hashing sorts by UTF-16 code units (`src/farmbench/core/canonical.ts#compareCodeUnits`); the fixed system order is asserted each tick. A replay of the same seed is a pure function.
- **Guard paths fail safely.** An unregistered handler code throws `TypeError` at `src/farmbench/tools/tool-codes.ts#requireToolResultCode` (loud, not silent); `#classifyToolError` keeps agent input as `VALIDATION_ERROR` and real faults as `HARNESS_ERROR`; provider errors end the day rather than throwing (`src/farmbench/providers/session.ts#runProviderDay`); a terminated run rejects mutations but still permits reads and `reflect` (`src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked`).
- **Support cost is separate from economic viability.** The committed reference year is unprofitable on all three published seeds (`docs/reference/scripted-year-baseline.json`; `-23,045,970 / -27,508,202 / -16,597,981` cents profit, committed-artifact via `lat.md/validity-evidence.md`), and every lens counterfactual is recorded on seed 3. That is an economic statement about calibration, not evidence that the settlement machinery faults.
- **Distressed valuation is bounded.** `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` is the sole liquidation basis and `#terminalLiquidationBeatsHolding` proves a final-window liquidation cannot beat holding; `#terminalSettlementPayout` is window-gated.
- **No runtime claim.** Repeatability is inferred from deterministic, side-effect-free source structure; no seed was executed in this audit.
