# Stage 3 - Cropping stop

Goal: verify only conservation easements restrict cropping, test partial-acre
enrollment, and prove whether the whole field or only enrolled acres leave
production. Hunting leases must not impose the conservation restriction.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Enrollment and cropping order gates |
| Reachable | Pass | Any owned field |
| Executed | Pass | `enrolledAcres` written for restricting kinds (`land-enterprises.ts:247-263`) |
| Effective | Partial | Agronomy and zone fanout subtract `enrolledAcres`; some non-crop paths only check `enterpriseUse` |
| Observable/recoverable | Pass | `enrolledAcresByField` reports croppable acres (`:665-677`) |
| Settled/durable | Pass | `enrolledAcres` persists on the field |
| Repeatable/economical | Pass | Hunting lease leaves cropping untouched |

## Trace

- `croppingAcresForLandEnterprise(field) = max(0, acres - enrolledAcres)`
  (`land-enterprises.ts:39-44`).
- Agronomy: `croppingFractionForField` uses that value (`agronomy.ts:1188-1196`),
  so partial enrollment removes only its acres.
- Zone fanout: `rejectOversizedCroppingOrder` rejects orders above croppable
  acres with `ACRES_EXCEED_CROPPABLE` and enabling `terminate_land_enterprise`
  (`zone-fanout.ts:40-61`).
- `enterpriseUse` is set only when the whole field is committed
  (`land-enterprises.ts:250-260`); `cropFullyCommittedForField` requires both
  `enterpriseUse` and zero croppable acres (`agronomy.ts:1199-1206`).
- Hunting lease: `restrictsCropping: false` (`land-enterprises.ts:73-81`), so
  fields are returned unchanged (`:263`).
- Persisted state: `FieldState.enrolledAcres`, optional `enterpriseUse`.
- Source symbols: `#croppingAcresForLandEnterprise`, `#croppingAcresZoneIds`,
  `src/farmbench/engine/agronomy.ts#croppingFractionForField`,
  `src/farmbench/engine/zone-fanout.ts#rejectOversizedCroppingOrder`.
- Evidence class: source-verified.

## Notes

- The carried F2 is effectively resolved for crop planting: partial acres are
  excluded through `croppingAcresForLandEnterprise`, not through
  `enterpriseUse`. It is not re-reported as open.
- Residual: code paths that gate only on `field.enterpriseUse !== undefined`
  (`registry-work-order-planting.ts:594`, `animal-enterprises.ts:341`,
  `perennial-blocks.ts:348`) do not see a partial enrollment. That is finding
  L5.
