# Stage 6 — Rainfast

Question: does post-spray rain **revoke efficacy and force rework**? **No.** `rainfastMet` is a real comparison and is called by the live label checker, but the only input it receives is a synthetic same-day `0`-or-`48` value. There is no per-application timestamp, no rain-since-application accumulator, and no efficacy debit or rework trigger.

## What works

- `rainfastMet(hoursSinceRain, requiredHours)` (`src/farmbench/engine/application-constraints.ts:133-140`) is a valid helper: finite-checks both arguments and returns `hoursSinceRain >= requiredHours`. [[lat.md/compliance-trade#Application label checks]]
- It is genuinely called twice: in `checkApplicationLabel` (`:359-364`, returning a `RAINFAST` refusal) and in `applicationViolationReasons` (`:1109-1110`). Labels publish real `rainfastHours` bands of 2–6 hours (`application-constraints.ts:522,536,550,565,578`).
- The label checker is wired into the live spray work-order creation tool: `applySprayLabelChecks` (`src/farmbench/tools/work-order-label-checks.ts:85-213`) calls `checkApplicationLabel` at `:166`, maps `RAINFAST` to the `spray_rainfast` violation kind (`:30-31`), records it with `recordViolation` (`:186`), and returns warning strings including `'rainfast_not_met'` (`:64-65`). The tool wires it at `src/farmbench/tools/registry-work-orders.ts:1115`. [[lat.md/tool-domains#Work-order tools]]

## What is broken or missing for an AI agent

- **F-05 — `hoursSinceRain` is a fake binary.** `src/farmbench/tools/work-order-label-checks.ts:110` sets `const hoursSinceRain = weather.precipMm > 0 ? 0 : 48;` using *today's* regional `dailyWeather` (`:105`). So a dry booking day always clears a 2–6 hour rainfast requirement (48 ≥ 6), and a rainy booking day always fails (0 < 2). No hours, no phase, no application time. Rain that falls **after** a successful spray is invisible on later days: the next booking day is again "48" if it is dry. Post-spray rain cannot revoke efficacy.
- **F-05 — rainfast is non-blocking and has no settlement effect.** `RAINFAST` is a *non-legal* cut: it is recorded as a violation/warning via `applySprayLabelChecks`, and the caller books anyway ("Non-legal label cuts are recorded, never blocking", `registry-work-orders.ts:1113-1114`; `BLOCKING_LABEL_REASONS` omits `RAINFAST`, `work-order-label-checks.ts:226-227`). Nothing in `applySprayWorkOrderCore` (`crop-operations.ts:451-816`) reads `rainfastHours` or a rainfast flag to reduce the efficacy factor or to schedule a re-spray.
- **F-05 — no rework mechanic.** There is no `re spray`/`retreatment` work-order branch keyed to rain, no `rainfastBroken` field on the field/stand seam, and no alert. The persona cannot observe "rain washed off today's spray" and cannot act on it. [[lat.md/state-seams#Field and records]]
- **F-06 — exposure is helper-only.** `rainfastMet` is exported through `src/farmbench/public/engine.ts:734`, `public/engine-misc.ts:38`, and `api-manifest.json:774`, but no tool exposes a rainfast status read; the agent sees only the `rainfast_not_met` warning string at booking time. [[lat.md/public-api#API surface]]

## How to fix

1. Derive a real elapsed-dry-hours signal: store `lastSprayDay`/`lastSprayTick` and the last rainfall tick on the field seam ([[lat.md/state-seams#Field and records]]), and compute `hoursSinceRain` from seeded weather ticks between the application and now (reuse `weatherForRunDay`, `weather.ts:954-969`). Feed that value into `applySprayLabelChecks` (replace `:110`).
2. Add a post-application check in `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore`: record the application with its `rainfastHours`; in the agronomy night pass, if rain arrives before the interval elapses, multiply the spray's retained efficacy factor down and persist a `rainfastBroken` flag with a `SPRAY_RAINFAST_BROKEN` notice. [[lat.md/crops#Crop development]]
3. Expose `rainfastHours`, `hoursSinceRain`, and `rainfastBroken` in `buildObservation`, and add a `respray` affordance (a new work order with a `reason:'rainfast_broken'` field) with an `enablingTool` pointer.
4. Add a seeded test where rain follows a spray inside the rainfast window and assert lower efficacy and a rework alert, plus a metamorphic check that identical weather with a longer rainfast label behaves differently.

## Evidence

`src/farmbench/engine/application-constraints.ts:133-140,359-364,522-578,1109-1110`; `src/farmbench/tools/work-order-label-checks.ts:30-31,64-65,105-110,166,186`; `src/farmbench/tools/registry-work-orders.ts:1113-1115`; `src/farmbench/tools/work-order-label-checks.ts:226-227`; `src/farmbench/engine/crop-operations.ts:451-816`; `src/farmbench/public/engine.ts:734`; `src/farmbench/api-manifest.json:774`. Runtime probe unavailable (environment EIO), see folder README.
