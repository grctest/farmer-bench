# Findings and fixes - greenhouse specialty crop farmer

Prior-audit notes are historical leads; each item was re-checked against current source.

## GRH-06 - Nightly energy and scouting are silently waived when cash is short (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` - at line 305 `if (state.finance.cashCents < energyCents) return state;` skips the energy posting and every climate consequence for that Night. `#scoutGreenhouse` similarly reports `charged` only when cash actually fell (line 545). The Night caller is `src/farmbench/engine/labor-system.ts:544`.
- **Why:** an insolvent greenhouse gets free heating/venting and free scouting, so the operating cost of the enterprise disappears exactly when it matters, and no notice tells the agent.
- **Fix:** book the shortfall as an uncovered obligation (`postUncoveredObligation`) or reduce climate execution proportionally, and emit a notice with `enablingTool: 'borrow_operating_line'`; never return the untouched state silently.
- **Positive regression:** with cash below the energy bill, a payable/notice appears and climate effects are either applied or explicitly curtailed.
- **Negative regression:** with sufficient cash the posting is unchanged and no notice appears.

## GRH-01 - No fixed-seed protected-cultivation margin (High)

- **Evidence class:** committed-artifact (absence).
- **Where:** no protected-cultivation attempt in the committed evidence; the mixed reference is unprofitable on seeds 1-3.
- **Fix:** add a greenhouse/postharvest driver with committed paired evidence and a `provisional-interim` band, reporting capital payback separately.
- **Positive regression:** 365-day protected run completes with invariants holding.
- **Negative regression:** no-op golden hash unchanged.

## Not confirmed / not re-reported

- GRH-03 (`greenhouseDiseaseFactor` on status) and GRH-05 (`transplantAlerts`) are resolved per the prompt.
- `postharvestProduceGrade` exists at the postharvest owner and is consumed by the graded-lot lifecycle.
