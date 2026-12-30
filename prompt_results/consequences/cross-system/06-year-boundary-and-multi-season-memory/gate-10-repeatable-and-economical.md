# Gate 10 — Repeatable and economical

- **Verdict: Not verifiable (source-verified path only).**
- **Evidence class:** source-verified for the structure; no `runtime-probed` evidence.
- **Question:** does a 730-day continuation reach terminal state without harness faults, deterministically across seeds, with support cost separate from economic cost?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | Full session path: `createRun`/`openSession` → agent tool calls (`get_observation`, field/livestock/finance/sale tools) → `end_phase`/`end_day`/`advance_one_day` → `scoreFarmRun` → `terminalSettlementPayout`; elicitation via `runner/dispatcher.ts#createSession` with `horizonEndAbsoluteDay`. |
| Registration / availability | `tools/registry.ts#TOOL_REGISTRY` fixed; `systems.ts#createStandardSystems` fixed 16 slots. |
| Handler | `engine/facade.ts#createRun`/`#endPhase`; `runner/dispatcher.ts#invokeTool`; `engine/tick.ts#runTick`. |
| Engine mutation | Every system deterministic; RNG coordinates include `yearIndex` (`core/rng.ts` `rngPhaseCoordinate`), so year 1 draws differ from year 0 as designed. `clockAtTick` reconstructs clock from tick. |
| Scheduler / Night caller | 4 phases/day (`PHASES_PER_DAY = 4`), so year 1 spans ticks 1460..2919, and 730 days spans 2920 ticks; `advancePhase` wraps cleanly. |
| Persisted state | `writeSnapshotImpl` snapshots per commit; repeat tick+hash reuse; `parseSnapshotRow` revalidates. |
| Observation / alert | `buildObservation` is deterministic given state. |
| Recovery action | Not exercised. |
| Buyer / disposal gate | Not exercised. |
| Ledger / NAV settlement | `scoreFarmRun(opening, terminal)` uses same truth; terminal basis rule documented. |
| Exact source symbols | `runner/dispatcher.ts#createSession`, `#clampSleepToHorizon`; `runner/phase-advance.ts`; `engine/clock.ts#clockAtTick`, `#advancePhase`; `engine/scoring.ts#scoreFarmRun`, `#terminalSettlementPayout`; `engine/facade.ts#endPhase`; `runner/results.ts` schema (`horizonDays` max 3650); `validity/gates.ts#validityReleaseReport`. |

## Repeatability assessment (source-only)

- **Clock**: `clockAtTick` derives `yearIndex = floor(daysElapsed/365)`; `advancePhase` and `assertClock` agree; 730 days is structurally valid.
- **Horizon**: `runner/dispatcher.ts` stores `horizonEndAbsoluteDay` and clamps `advance_one_day`/sleep to it; `runner/results.ts` allows `horizonDays` up to 3650. `SEASON_HORIZON_DAYS` defaults to 365 but the runner API is not limited to one year.
- **Determinism**: state hashes depend only on canonical state; RNG is seeded by `seed` and `(yearIndex, phase, entityType, entityId)`; system order is fixed by `CANONICAL_SYSTEM_ORDER`; `assertSameSystemSet` rejects missing/extra systems.
- **Harness faults**: no source-level exception was found in the two-year path that would fail at year 2 (`yearIndex` arithmetic uses absolute ordinals in the audited functions). The known zero-caller parity assertion (F-01) is inert, not a fault.
- **Support cost vs economic cost**: support cost (tool call counts/round budgets/observation size) is separate from ledger/NAV. Rounds are bounded by `clock.ts` phase budgets and `provider` prompt trimming; no evidence of support cost changing with year 2 that would break the harness.

## What could not be concluded

- **Determinism at 730 days for seeds 1, 2, 3 was not executed.** The verdict is therefore **Not verifiable** for this gate.
- **No economic cost of multi-year carryover was measured** (yield loss, price change, payable wall, payout).
- No harness-fault test at day 365→1 or 730 was run; the audit cannot certify "no harness faults" empirically.

## Suggested fixed-seed probe (if authorised later)

Create a session with `seed: "1"` (then `"2"`, `"3"`), opening `standard`, `realism_v1`, full observability, herd detail, baseline perturbation, `horizonEndAbsoluteDay: 730` (2 × 365). Call `get_observation` at day 1, day 365 night, day 1 year 1 and day 365 year 1; assert:
1. `state.clock.yearIndex` reaches 1 and `day` wraps correctly;
2. every gate's persisted field equals its pre-boundary value except documented decays;
3. ledger balances/Nav and `terminalSettlementPayout` reconcile one basis;
4. terminal state is reachable and no harness error is recorded.

Runtime-probe evidence: **none**. Evidence class for this gate remains source-verified.
