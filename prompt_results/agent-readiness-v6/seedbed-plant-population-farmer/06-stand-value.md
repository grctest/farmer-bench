# Stage 6 — Stand value (source-verified)

**Verdict: Partial.** Standing-crop valuation is engine-authoritative, consumes persisted stand terms, gives failed stands zero, and NAV includes zoned stands by zone acres. The persona cannot *observe* its zoned stand's thin-stand value because `get_field_status`/`establishmentBlockFor` read `field.cropStand` (F-SP-05), and the establishment terms that should shape value are dropped on that path (F-SP-04).

## Complete trace

| Gate | Current source | Evidence class |
|---|---|---|
| Public tool / action / schema | `get_field_status` (`observability.ts#495`, establishment block at 1183–1188); `get_nav_breakdown` (`observability.ts`, catalog line 16); `get_crop_guide` (order 7.5); `get_seed_population_guide` | source-verified |
| Registration / availability | all phase `'*'` observe tools, no prereq; registered once | source-verified |
| Handler | `growingCropValueCents` (`crop-valuation.ts#42-67`) returns 0 for `stage === 'failed'` or non-annual; uses `biologicalYieldPerAcre ?? yieldPotentialPerAcre * cumulativeQuality * progress` (progress = `min(1, gddAccrued/gddTarget)`) × acres × net price (reference minus provisional 20% harvest cost) | source-verified |
| Engine mutation | none in reads; `computeNav` calls the valuator | source-verified |
| Scheduler / Night caller | Night agronomy advances `gddAccrued`, `cumulativeQuality`, daily quality product; scoring recomputes marks | source-verified |
| Persisted state / invariants | valuation terms attached at stand creation (`crop-completion.ts#1166+`, `crop-zones.ts#zoneValuationFor`); `assertStateInvariants#assertCropStands`; malformed/missing valuation refused at zero in NAV (`scoring.ts#1479-1493`) | source-verified |
| Observation / alert | `establishmentBlockFor` (`w3-read-tools.ts#85-105`) publishes populationFactor, seedQuality, yieldPotential, emerged/target population, `establishmentBonusPct`, band, basis `settled crop stand`; `get_field_status` publishes it only when `field.cropStand` exists | source-verified |
| Ledger / NAV | `scoring.ts#computeNav` 1032; `FORCED_LIQUIDATION_HAIRCUTS.growing = 0.85` (1054); `zoneCropValues` (`realism/zone-nav.ts#17-60`) sums non-failed zone stands on zone acres with grid-quality factor, called at scoring 1469–1473; no double count with field stands | source-verified |

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| Value derives from persisted population/quality/establishment | `crop-valuation.ts#42-67` reads stand fields; `growingCropValueCents` uses `biologicalYieldPerAcre` and `cumulativeQuality` | source-verified | Pass |
| Failed stand valued at zero | `crop-valuation.ts#43`; `zone-nav.ts#29` filters failed stands | source-verified | Pass |
| Thin-stand value is disclosed through `get_field_status` | `establishmentBlockFor` reads `field.cropStand`; zoned opening has no field stand | source-verified | **Fail — F-SP-05** |
| A queued/proposed order is not valued as a completed stand | no stand exists until `applyPlantCompletion`/`plantZone`; `zoneCropValues` only reads `cropStand` | source-verified | Pass |
| NAV includes zoned stands | `scoring.ts#1469-1473` + `realism/zone-nav.ts#17-60` | source-verified | Pass |
| Establishment terms (depth/downforce/target) shape value on opening | whole-field factor path skipped for zoned orders (`runScheduler` 2677); zoned `plantZone` has no seedbed/setup factor | source-verified | **Fail — F-SP-04** |
| Forced-liquidation haircut applied at scoring, not in the valuator | `crop-valuation.ts#14-18` alias note; `scoring.ts#1054, 1241, 1375` | source-verified | Pass |
| NAV survives tick/phase/year | `assertStateInvariants`, year-indexed harvest summaries | source-verified / committed-artifact | Pass |

**Findings:** F-SP-05 (High), F-SP-04 (Critical). Fixes and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md). Runtime was not re-probed; no dollar figure is claimed.
