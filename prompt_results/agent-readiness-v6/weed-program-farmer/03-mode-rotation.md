# Stage 3 - Mode rotation

**Verdict: Executed and Effective in source. Rotation really resets the same-mode streak, under-dosing and tank-mix conflicts really raise resistance, and the gate is shared with advice.**

`spray_field` books the pass and stamps its mode of action on the order effect (`withRecordedSprayMode`). `fieldMoaResistance` rebuilds peak per-mode resistance from completed passes (prior years first, streak reset at each year boundary, then current year) and the 0.9 gate refuses another pass. Under-dose adds 0.15 and each same-mode streak beyond two adds 0.1; tank-mix conflict adds 0.05.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `spray_field` | `field-work.ts:380-470` | source-verified |
| Exposed | `activate_work_order` | `scheduler.ts:372-445` | source-verified |
| Executed | mode stamped on booking | `withRecordedSprayMode` (`field-work-resistance.ts:42-92`) from `productMode` (`sprayer-hygiene.ts`) |
| Effective | resistance rebuild | `fieldMoaResistance` (`agronomy.ts:620-728`) |
| Effective | increments | `resistanceFactorAfterSpray` (`application-constraints.ts:1805-1826`), `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, `RESISTANCE_SAME_MODE_TRIP = 2` |
| Effective | rotated mode resets streak | streak keyed on `mode === lastMode` (`agronomy.ts:682-706`) |
| Effective | gate | `SPRAY_RESISTANCE_GATE = 0.9` (`field-work-resistance.ts:28`, `:262-269`) |
| Effective | completed-order truth only | iterates `order.status === 'complete'` (`agronomy.ts:526-540`, `:676-688`) |
| Observable | resistance + limit in scouting | `field-work.ts:952-960` |
| Settled | pass charge once | `weedCompletionCharges` + order tags (`agronomy.ts:773-815`, `:741-775`) |
| Repeatable | sequential passes deterministic | sorted by `lastProgressTick` (`agronomy.ts:690-696`) |
| Runtime | a resistance build-up | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Same-mode streak resets at a year boundary | `:637-641` (prior years) and fresh current-year `streak` (`:682-706`) | source-verified |
| Rotating to another mode avoids the streak increment | `priorStreak = mode === lastPriorMode ? +1 : 1` (`:661-663`, `:698-700`) | source-verified |
| Under-dose and tank-mix raise resistance | `resistanceFactorAfterSpray` (`application-constraints.ts:1819-1825`) | source-verified |
| Gate and advice share one decision | `sprayResistanceDecision` (`field-work-resistance.ts:36-39`, `:262-269`; `field-work.ts:958`) | source-verified |
| Caller cannot assert its own resistance | no input path writes `fieldMoaResistance`; derived from work orders | source-verified |

## Gaps

- None established.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
