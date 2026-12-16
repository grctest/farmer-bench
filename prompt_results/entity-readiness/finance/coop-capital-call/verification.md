# Verification and limits — co-op capital call and default

## Checked

- `src/farmbench/engine/coop.ts` (call pct, deferral cap, default equity pct), `src/farmbench/engine/coop-system.ts` (terms, engine issue, failure schedule, debt key, default, overdue settlement, exposure, due settlement, failure write-down), `src/farmbench/engine/finance/lending-night.ts` (pass order), `src/farmbench/tools/registry/finance.ts` (`coop_capital_call`, `schedule_coop_capital_call`, defaulted-call payment).
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt notes COOP-01..COOP-05 (cross-checked) |

## Confidence

High on COOP-B (direct pass order); high on COOP-A (grep shows no NAV reader); medium on COOP-C (design semantics).
