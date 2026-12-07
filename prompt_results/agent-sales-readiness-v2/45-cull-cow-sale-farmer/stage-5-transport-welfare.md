# Stage 5 — Transport welfare

`transportWelfare`: does a poor welfare result change the sale outcome or only decorate it?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Welfare model | `livestock-welfare.ts#transportWelfare` (331-377) | source-verified | Works |
| Payout multiplier applied | registry-livestock.ts:2858-2867 | source-verified | Works |
| Mortality head removed | registry-livestock.ts:2854-2858, 2895-2901 | source-verified | Works |
| Violation recorded | `recordWelfareViolation` at 2871-2873 | source-verified | Works |
| Hard journey limit | transportWelfare:346 only pushes an `issues` string | source-verified | Missing |

## Trace

Transport condition and hours drive `transportScore`, `shrinkPct`, `mortalityPct` and `payoutMultiplier` (`conditionMultiplier * (1 - shrink) * max(0.75, 1 - mortality*10)`). The handler multiplies net revenue by that multiplier, removes transport mortality head, and records a welfare violation when `transportScore < 30` or poor transport over 8h.

## Agent view

- **Works:** poor transport materially cuts cash and can kill head; it is not decorative.
- **Broken:** even a 25-hour, "poor" journey settles at the 0.75 payout floor with only an advisory issue; there is no refusal or override requirement for a journey the model itself labels "exceeds welfare limit".
- **Fix:** reject journeys beyond a published maximum (or require an explicit `acceptWelfareRisk` flag) with a specific code, as other welfare gates do.
