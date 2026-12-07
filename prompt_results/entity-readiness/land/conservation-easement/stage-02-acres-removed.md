# Stage 2: Acres removed

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Croppable acres | `land-enterprises.ts:39-44` `croppingAcresForLandEnterprise = max(0, acres - enrolledAcres)` | source-verified |
| Zone allocation | `land-enterprises.ts:46-59` `croppingAcresZoneIds` | source-verified |
| Plant fan-out | `zone-fanout.ts:45,67` uses both helpers | source-verified |
| Yield potential scaling | `agronomy.ts:1194` `min(1, cropping/full acres)` | source-verified |
| Zero-crop block | `agronomy.ts:1204` blocks when croppable `<= 0` | source-verified |
| Zone crop ids | `agronomy.ts:2100` `croppingAcresZoneIds(field.zones, field)` | source-verified |
| Field flag | `land-enterprises.ts:247-262` sets `enrolledAcres` and, when fully committed, `enterpriseUse: 'conservation_easement'` | source-verified |

The enrolled acres are excluded from the live planting fan-out, the zone crop
selection and the yield-potential scaling (and blocked entirely at zero), not
just from one report. Partial enrollment still removes acres via `enrolledAcres`
even though `enterpriseUse` is only set when all acres are committed.

Stage 2 verdict: **fully functional**.
