# Verification

## What was verified

- Every helper named by the lens exists and has a live caller (expiry predicate, dating primitives, imagery alerts, enabling tools).
- Pre-expiry imagery and advice warnings both use a 2-day window.
- Expired imagery is refused at the prescription mutation boundary.

## What was not verified

- No fixed-seed 365-day dispatcher probe was run (not authorized; `bash` deliberately not used for this audit). Runtime behaviour is **not re-probed**.
- No `bun test`, check chain, model provider or lat CLI was run.

## rg queries used

```bash
rg -n "imageryAlerts|offsetInfoDays|addInfoDays|infoNotExpired" src/farmbench
rg -n "requestConsultation|advanceConsultationNight|consultationAlerts|imageryAlerts|adviceAlerts" src/farmbench
```

## Evidence summary

| Symbol | Class | Location |
|---|---|---|
| `infoNotExpired` | source-verified | `engine/info-state.ts:324` |
| `addInfoDays` / `offsetInfoDays` | source-verified | `engine/info-state.ts:307`, `:335` |
| `imageryAlerts` | source-verified | `engine/imagery.ts:364` |
| `adviceAlerts` | source-verified | `engine/info-state.ts:268` |
| observation merge | source-verified | `engine/observe-views.ts:3406`, `:3412` |
| `order_imagery` | source-verified | `tools/registry/imagery.ts:26` |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime marked not re-probed.
