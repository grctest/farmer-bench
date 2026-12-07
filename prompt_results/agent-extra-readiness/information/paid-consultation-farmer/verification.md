# Verification

## What was verified

- `requestConsultation` debits a balanced ledger entry and records the arrival night.
- `advanceConsultationNight` is driven from the Night path (`finance-system.ts:196`) and holds replies until arrival.
- Topics are restricted by `SPECIALIST_TOPICS`; suggestions are a closed enum.
- The per-specialist cap is applied per year in the request path.

## What was not verified

- No fixed-seed 365-day dispatcher probe was run (not authorized). Runtime is **not re-probed**.
- No test suite, check chain, model provider or lat CLI was run.

## rg queries used

```bash
rg -n "requestConsultation|advanceConsultationNight|consultationAlerts|imageryAlerts|adviceAlerts" src/farmbench
```

## Evidence summary

| Symbol | Class | Location |
|---|---|---|
| `SPECIALISTS` | source-verified | `engine/consultation.ts:35` |
| `requestConsultation` | source-verified | `engine/consultation.ts:306` |
| `advanceConsultationNight` | source-verified | `engine/consultation.ts:527` |
| Night caller | source-verified | `engine/finance-system.ts:196` |
| `consultationAlerts` | source-verified | `engine/consultation.ts:1330` |
| `manage_consultation` | source-verified | `tools/registry/consultation.ts:39` |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime marked not re-probed.
