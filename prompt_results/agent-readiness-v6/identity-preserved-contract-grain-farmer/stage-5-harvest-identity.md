# Stage 5 - Harvest and identity

Harvesting a clean lot and persisting measured identity evidence (isolation, sampling, documents) that settlement reads instead of caller labels. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `harvest_field`, `record_isolation`, `sample_lot`, `file_specialty_document` registered once | `field-work.ts`; `markets-specialty.ts:698,625,560` | source-verified | Pass |
| Harvest | Mature, trafficable field; order binds qualified resources or returns an activation hint; completion creates the lot | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified | Pass |
| Malting quality | Protein, moisture and germination bands settle malting quality from persisted harvest report values | `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality`; `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen` | source-verified | Pass |
| Sampling | `sample_lot` derives the identity record from state (`deriveIdentityRecord`), persists it on the lot and the field, and returns gates/failures; it never accepts caller booleans | `markets-specialty.ts:625-692`; `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` | source-verified | Pass |
| Isolation | `record_isolation` persists a measured isolation distance on field/lot identity; settlement ignores a caller `isolationDistanceM` (echoed in `ignoredArgs`) | `markets-specialty.ts:698`; `markets-specialty.ts:1369-1382` | source-verified | Pass |
| Cleanout/off-type/refuge/audit | Gates derive from persisted evidence: cleanout hours, off-type tolerance (`OFF_TYPE_TOLERANCE_PCT`), refuge seam, stewardship audit | `specialty-contracts.ts#specialtyIdentityGates`, `#cleanoutComplete`, `#stewardshipAudit` | source-verified | Pass |
| Saved-trait blocks and fines | A saved-trait seed is `PLANTING_BLOCKED` at settlement, posts the licence fine once, and stamps `stewardshipAuditPassed: false` on the lot | `markets-specialty.ts:838-877`; `specialty-contracts.ts#stewardshipAudit` | source-verified | Pass |
| Lot/field provenance | Identity is written to the lot and its source field; settlement derives from the seed chain (`seedChainForLot`) rather than a caller argument | `markets-specialty.ts:674-680`; `specialty-contracts.ts#deriveIdentityRecord` | source-verified | Pass |
| Caller labels ignored | `passedSpec`, `ipPremiumCentsPerBu`, `cleanoutHoursLogged`, `cleanoutHoursRequired`, `offTypePct`, `isolationDistanceM`, `grade`, `variety`, `varietyApproved` are echoed as ignored at settlement | `markets-specialty.ts:1369-1382` | source-verified | Pass |
| Rejections | `IDENTITY_GATES_FAILED` lists failed gates with `sample_lot` as enabling tool; canola-oil feed diversion is the only haircut outlet | `markets-specialty.ts:1166-1235` | source-verified | Pass |

## Notes

- Identity evidence is derived and persisted by `sample_lot`, then read back at settlement; a caller cannot pass a boolean to clear a gate (source-verified).
- Failed gates fail closed, with the one documented diversion path at the published failed-lot price (source-verified).
