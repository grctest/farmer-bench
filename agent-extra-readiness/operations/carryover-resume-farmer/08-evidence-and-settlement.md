# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that the resume/cancel rules hold, or is the loop cosmetic?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| Clock ticks in no-op year | 1460 (365 × 4 phases) | `bun run farmbench run --seed 1`: `steps: 1460` |
| Terminal hash / NAV | `8a648f99…` / 19,359,296 cents | same run |
| Dispatcher ticks with a seeded overdue paused order | 1460, no failure, final clock year 1 / day 1 / morning | `probe-07-season.ts` |
| First cancellation | tick 2, `status:cancelled`, `reason:overdue_window_closed` | same probe |
| Overdue notices in full year | 1 (`WO-001 overdue 22 days; auto-cancelled`) | same probe |
| Order at final clock | still `cancelled` | same probe |
| `get_action_capacity.pausedOrders` at final clock | `[]` | same probe |
| Stale-pause cancel at night | `cancelled`, reason `stale_paused_order`, **no** matching notice | `probe-07-paused-cancel.ts` |
| Night planned resumes vs state | `plannedResumes:1`, order still `paused_weather` | `probe-07-telemetry-only.ts` |
| Sunk-cost booking on decision cancel | 0 ledger entries | inline `WEATHER_WINDOW_CLOSED` probe |

## What works

- The horizon and clock are real: `bun run farmbench run --seed 1` completes 1460 ticks (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` × four phases), and the dispatcher-driven year also completes 1460 ticks with no failure. The year is not a stub.
- Overdue cancellation is observable and durable in a full year: the seeded order cancels at the first night, emits exactly one `OVERDUE_ORDER` notice, and remains cancelled through year rollover. A text-only agent can read that notice via `get_notices`/`buildObservation`.
- Machine-hold release is observable at the night tick: a 6-day stale pause goes `machineId:'utility_tractor_75' → null, stale:true` (`probe-07-machine-hold.ts`).
- The 21-day paused cap, the 21-day overdue cap, the 5-day machine hold, and the 7-bump cap are all real constants with live night-pass callers (stage 5/6).
- `resumeTelemetry` is persisted into `extendedSystems` and returned by `get_action_capacity`, so the engine records *something* about resume activity each night.

## What is broken or missing for an AI agent

- **A plain fixed-seed year is silent about resume/cancel.** The no-op `farmbench run --seed 1` produces no work orders, so no paused order, auto-resume, bump, or cancel ever occurs; the observable evidence only appears when the auditor seeds a paused order. There is no public tool that replays or summarizes carry-over events for a completed year.
- **The telemetry records intentions, not effects.** `plannedResumes` is computed from `autoResumePlan` but no order is resumed by that plan (stage 4), so `get_action_capacity.resumeTelemetry` can claim a resume that did not happen. Conversely `resumeCount` is incremented by the scheduler's own bypass path (stage 3), not by the documented state machine.
- **No settlement for decision-level cancellations.** `autoResumeDecision`'s `sunkCostCents` is echoed in tool data but never posted; the live stale/overdue cancellations post no ledger entry either. The "sunk-cost booking" in `lat.md/scheduler.md#Carry-over and resume:41` has no observable financial effect.
- **Silent stale-pause cancellation loses the reason.** The cancelled order becomes terminal and is filtered from `buildObservation` (`observe.ts:1583-1585`), and no notice is emitted at `index.ts:1035`, so the agent cannot learn why the order disappeared.
- **No profitability question is answered here by design** (scope guardrail), but the tested loop also never reaches a decision-driven resume: every observed `paused_weather → active` transition in the year came from the bypass path, while every observed cancellation came from a separate night-pass branch.

## Fix

1. Emit a bounded `carryOver` block in the end-of-year result / `buildObservation` with counts and order ids for `paused → resumed` (with the decision code), `bumped`, `overdue_cancelled`, and `stale_cancelled`, derived from the same state transitions the engine applies.
2. Make `plannedResumes` mean "resumes actually applied" by applying the night `autoResumePlan`, and rename the advisory field to `eligibleResumes` if the plan must stay read-only.
3. Post the `sunkCostCents` ledger entry when a decision cancels an order, and decide/document whether the night stale/overdue cancels charge similarly.
4. Add the `STALE_PAUSED_ORDER` notice at `index.ts:1035` so every automatic cancel has an observable reason.
5. Add a regression probe to the repository that seeds a paused/overdue order at seed 1, runs 1460 dispatcher ticks, and asserts that observed resumes/cancels match the published constants and decision codes.

## Evidence citations

`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`; `src/farmbench/engine/scheduler/index.ts:1029-1124`; `src/farmbench/engine/observe.ts:1583-1585`; `src/farmbench/tools/registry/scheduler.ts:190-204,230-231`; `lat.md/scheduler.md#Carry-over and resume:37-41`; `lat.md/simulation.md#Phase clock`; probes `probe-07-season.ts`, `probe-07-bounds.ts`, `probe-07-machine-hold.ts`, `probe-07-paused-cancel.ts`, `probe-07-telemetry-only.ts`, and `bun run farmbench run --seed 1`.
