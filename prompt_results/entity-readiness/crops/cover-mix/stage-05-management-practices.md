# Stage 5 — Management practices: best and worst

**Stage question:** Are the interseeding, grazing and termination seams real state-changing handlers, and do bad practices (drill as sole crop, wet/frozen seedbed, skip termination, early graze) behave safely?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| `plant_intercrop` handler | `src/farmbench/tools/registry/intercropping.ts:26`; engine `intercropping.ts:162` | source-verified | confirmed |
| `graze_cover_crop` handler | `registry/intercropping.ts:49`; engine `intercropping.ts:255` | source-verified | confirmed |
| `terminate_intercrop` handler | `registry/intercropping.ts:89`; engine `intercropping.ts:432` | source-verified | confirmed |
| Grazing requires a herd | `registry/intercropping.ts:53` (`available: state.livestock.length>0`); `intercropping.ts:290-310` | source-verified | **domain-gated (CM-01)** |
| Grazing returns manure N to field | `intercropping.ts:390-410` (`applyNutrients`) | source-verified | confirmed |
| Grazing keeps a residue floor | `intercropping.ts:102` (`MIN_COVER_FORAGE_KG_HA`), `:340` | source-verified | confirmed |
| Termination banks N + residue | `intercropping.ts:456-470` | source-verified | confirmed |
| Interseed sets full biomass at plant | `intercropping.ts:196-200` (`forageKgHa += profile.forageKgHa`) | source-verified | **not grown** |
| Sole-crop drilling of cover allowed | `registry-work-order-planting.ts:662-665` (null yield but non-null service credit passes) | source-verified | confirmed (intended? see CM-HAY-H1) |
| Blocked work recoverable | `intercropping.ts` returns codes with `enablingTool` | source-verified | confirmed |

## Full trace

`plant_intercrop` → `plantIntercrop` (field.intercrop, forageKgHa, paid seed cost) → `graze_cover_crop`/`terminate_intercrop` → field soil/residue/forage mutation → Night (`advanceForageNight` for the forage seam) → observation (`get_intercrop_status`).

## Source-verified specifics

- All three seams mutate persisted field state (not notices): plant writes `intercrop`, graze writes a `CoverGrazingRecord` plus soil N, terminate writes `terminatedYearIndex` plus soil N and residue.
- Early grazing is refused below the 800 kg/ha floor with a specific reason.

## Gaps

- **CM-01:** `graze_cover_crop` is unavailable unless the farm owns livestock, so a no-herd cover persona cannot graze. This is the documented open caveat.
- **CM-BIOMASS-M1:** the interseed seam grants the full biomass at planting, so "leaving it to grow" has no effect on the credit.
- `terminate_intercrop` does not post the service credit (CM-SEAM-H1).
- No runtime probe.
