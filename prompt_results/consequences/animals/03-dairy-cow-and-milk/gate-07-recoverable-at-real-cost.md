# Gate 7 — Recoverable at real cost

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Milking cadence | restore sessions; no double recovery | `missedMilkingFactor` (`dairy-operations.ts:167`), `livestock-tick.ts:1028-1032` | source-verified |
| Udder treatment | clears cases + withdrawal once per phase | `treat_mastitis` (per `lat.md/livestock.md:93`), `recordTreatment` (`livestock-health.ts:143`) | committed-artifact |
| SCC diagnostic | measured result, records mastitis + withdrawal | `runHealthDiagnostic` (`herd-health-programme.ts:290-315`) | source-verified |
| Cooler service | paid capacity restore | `COOLER_SERVICE_COST_CENTS` (`dairy-operations.ts:294`), `coolerForHerdWithTank` (`:481`) | source-verified |
| Tank clean / dump | paid CIP or disposal | `manage_dairy` cleanup (`lat.md/livestock.md:91`) | committed-artifact |
| Dry-off | enforced at 305 days | `shouldDryOff` (`dairy-operations.ts:1000`), `dryOffEconomics` (`:1305`) | source-verified |
| Cull/replace | cull value + purchase cost | `cullValueCents` (`livestock-breeding.ts:90`) | source-verified |

## Verdict

Functional. Recovery is paid and once-gated; the withdrawal from a mastitis treatment blocks milk sale until it lapses, and repeated same-day chores do not stack credits (`care.ts:500`).
