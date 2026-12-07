# Stage 4 - Night posting

Does `patronageNight` actually post the distribution on the finance night path?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposure | `patronageNight` (`src/farmbench/engine/finance/transfers-night.ts:54-158`) | source-verified |
| Reachable | called by `createFinanceSystem` (`src/farmbench/engine/finance-system.ts:181`) every night | source-verified |
| Gate | `clock.day === 365` and co-op seam present (`transfers-night.ts:64`) | source-verified |
| Idempotency | `lastPatronageYearIndex !== clock.yearIndex` (`:66`), set at `:85`/`:150` | source-verified |
| Tax ordering | on day 365 patronage runs before the tax audit (`finance-system.ts:167-184`) | source-verified |
| Effective | **no**: eligible bushels are always 0 after `deliver_to_coop` (`community.ts:798-801`) | source-verified |

## Trace

- The composer deliberately moves the tax audit after patronage on the final night so cash patronage is in measured income (`finance-system.ts:167-184`).
- `patronageNight` reads delivered minus patronized bushels, prices them at 5c/bu, splits 50/50 and posts (`transfers-night.ts:67-141`).
- The only delivery writer increments delivered **and** patronized by the same amount, so the branch body cannot run; the else-branch (`:142-154`) only advances the year marker.

## Result

Wired but unreachable (F37-01). The idempotency and ordering mechanics are correct; the input can never be positive.
