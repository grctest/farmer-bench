# Stage 5 - Condition decay and service

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Wear | `useAutomationAsset` decrements condition by 1 per executed night, returns undefined at 0 (`src/farmbench/engine/automation-assets.ts`) | source-verified |
| Worn-out stops execution | `assetForRule` never returns a worn asset; the rule reports advisory | source-verified |
| Service | `serviceAutomationAsset` restores to 100 for the profile's annual maintenance (900,000c), `INSUFFICIENT_FUNDS` otherwise | source-verified |
| Alert | `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` drives `automationAssetConditionAlerts` | source-verified |

## Findings

### RM-F02 - Wear is one point per night regardless of load or use (Low)

A 6 kW milker wears exactly like a 2 kW scraper (condition -1 per executed night). This is a simplification, not a break.

- Fix (optional): scale wear by `powerKw` or hours.
- Positive regression: the milker needs service sooner than a low-load asset under the same schedule.
- Negative regression: no execution -> no wear.
