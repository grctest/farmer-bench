# Stage 4 — Termination

Does termination apply the 0.2 clawback and clear the field, and is a missed duty observable?

**Result: works.**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Early exit claws back 20% of the annual payment | `EARLY_EXIT_CLAWBACK_SHARE`, `terminateLandEnterprise` | src/farmbench/engine/land-enterprises.ts:113, 353-375 | source-verified |
| Termination clears `enterpriseUse` and `enrolledAcres` | field cleanup | src/farmbench/engine/land-enterprises.ts:377-388 | source-verified |
| Clawback posted to the enterprise account, cash reduced | ledger entry | src/farmbench/engine/land-enterprises.ts:359-375, 395-398 | source-verified |
| Missed duty is marked breached and clawed back at Night | `advanceLandEnterpriseNight` | src/farmbench/engine/land-enterprises.ts:474-562 | source-verified |
| Night pass is actually invoked | events.ts | src/farmbench/engine/events.ts:1228 | source-verified |
| Duty is observable/actionable before it breaches | `landEnterpriseAlerts` + `honour_land_enterprise_duty` | src/farmbench/engine/land-enterprises.ts:565-602; src/farmbench/tools/registry/land-enterprises.ts:94-122 | source-verified |

## Trace notes

Termination repays the published 20% share and frees the field. A duty left unhonoured past its due day is visible in alerts (medium severity, enabling tool named), and at Night it is marked breached with a clawback notice. Honouring the duty before the due day avoids the clawback.
