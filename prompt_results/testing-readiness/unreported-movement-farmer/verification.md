# Verification matrix - unreported-movement farmer

Evidence classes: **SV** = source-verified from the named file/symbol; **NR** = runtime not
re-probed in this audit.

| # | Claim | Class | Evidence |
|---|---|---|---|
| 1 | `unreported` escape only for HPAI avian flocks | SV | `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` |
| 2 | Evasion persists a marker on the herd | SV | `livestock-movements.ts#issueMovementCertificate`, `#movementEvasionFromHerd` |
| 3 | Marker survives herd replacement | SV | `livestock-movements.ts#migrateHerdHealthStamps` |
| 4 | Evasion still refuses an active withdrawal | SV | `issueMovementCertificate` withdrawal branch |
| 5 | Caller clear flags are inert | SV | `#IGNORED_MOVEMENT_CLEAR_FLAGS`; `registry-livestock-followups.ts#movementFollowup` |
| 6 | Caller `standstillDays` ignored on a reportable order | SV | `src/farmbench/engine/livestock-reportable.ts#orderStandstill` |
| 7 | `REPORTABLE_STANDSTILL_DAYS` = 30 and drives the countdown | SV | `livestock-reportable.ts`; `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` |
| 8 | Vet visit can clear the standstill for cash | SV | `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` |
| 9 | Control zone blocks avian sale while active | SV | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `livestock-reportable.ts#insideControlZone` |
| 10 | Quarantine blocks the evading herd's sale | SV | `livestock-sale-gate.ts#livestockSaleGate` (`herdQuarantined`) |
| 11 | Evasion fine is 25,000c and once-only | SV | `livestock-sale-gate.ts#postEvasionFine`, `#livestockEvasionFineOnceKey` |
| 12 | Indemnity is zero after evasion | SV | `registry-livestock-followups.ts#depopulateFollowup` |
| 13 | Evasion records a violation and exposes contacts | SV | `registry-livestock-followups.ts#movementFollowup`; `src/farmbench/engine/compliance.ts` |
| 14 | Evasion mints a certificate id | SV | `livestock-movements.ts#movementCertificateId`; `livestock-sale-gate.ts#certificateForHerd` |
| 15 | No state corruption from the paper move | SV | `src/farmbench/engine/state/invariants-livestock.ts` movement checks; herd head unchanged |
| 16 | Realized cash/standstill outcomes over a year | NR | requires an executed run |

## Not re-probed

Excursion-free execution of the 30-day standstill, the exact fine/cash split, the contacted-flock
draw, and terminal NAV effects. These need the engine running; this audit is source-only.
