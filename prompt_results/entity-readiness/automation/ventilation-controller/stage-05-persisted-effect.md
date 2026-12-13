# Stage 5 - Effect on persisted state

**Verdict: Partially functional.** The +0.5 health mutation is real and persisted, but it is not tied to frost or thermal stress (VC-M1).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Branch dispatches | Pass | source-verified | `automation-effects.ts#applyAutomationEffect` (801-847) -> `autoVentilation` (816-817) |
| Real persisted mutation | Pass | source-verified | `healthPct: Math.min(100, healthPct + 0.5)` written to `state.livestock` (369-400, especially 381-386) |
| Not message-only | Pass | source-verified | livestock array rewritten (391-399) |
| Housing scope | Pass | source-verified | only herds with `housing !== 'range'` (373-377); linked herd when `linkedId` set (81-90) |
| No-op when capped | Pass | source-verified | `changed` flag returns the input state when every herd is at 100 (388-390) - so no wear
| Downstream read | Pass | source-verified | `healthPct` feeds livestock condition, mortality and production in `src/farmbench/engine/livestock-tick.ts` (e.g. 390-410, 1730, 1748)
| Frost / thermal-stress gate | **Fail** | source-verified | no weather, event or `thermallyStressed` input is read in `autoVentilation` (369-400) or the Night path (`automation.ts:685-747`)

## Trace

Night: bound controller -> `autoVentilation` -> for each confined herd below 100 health, +0.5 health -> persisted herd state -> later livestock systems and observation read `healthPct`. Nothing in the path consults frost, temperature or thermal stress, so a "frost heater" runs every Night of the year.

## Fix

See VC-M1 (stage 3). Regression scenarios: frost Night executes and warm Night does not; a capped herd still yields no wear.
