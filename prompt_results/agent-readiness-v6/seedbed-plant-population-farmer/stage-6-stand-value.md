# Stage 6: Stand value — seedbed-plant-population-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`growingCropValueCents` and `computeNav` against persisted population, seed quality, establishment and stress; `get_field_status` and NAV must disclose thin-stand value and must not value a queued or proposed order as a completed stand.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_field_status` (`*`); scoring invoked at settlement/snapshot, not as a tool | source-verified |
| Provider schema / fallback / aliases | Read-only field id keys; no caller-supplied valuation keys | source-verified |
| Dispatcher validation | Read path; no mutation | source-verified |
| Handler | Field status publishes `cropStand` with population/quality; no standalone NAV tool in this lens | source-verified |
| Engine mutation | `growingCropValueCents(stand, acres)` derives value from persisted stand fields | source-verified |
| Scheduler / Night caller | `computeNav` runs at commit boundaries and end-of-season scoring | source-verified |
| Persisted state / invariants | Stand valuation inputs persist across ticks; `assertStateInvariants` guards state | source-verified |
| Observation / alert | Thin stands show low emerged population and `replantRecommended`; no explicit "thin-stand NAV" line | source-verified |
| Ledger / NAV / scoring | `computeNav` adds growing value only for `field.cropStand`; proposed/queued work orders create no stand and no value | source-verified |

## Positive path

A dense, well-emerged stand carries a larger growing-crop NAV than a thin stand with the same crop and acres.

## Negative / guard path

A queued or proposed planting creates no `cropStand` and is not valued; a failed stand values near zero. Source-only audit cannot demonstrate the NAV delta numerically.

## Exact source citations

- src/farmbench/engine/crop-valuation.ts#growingCropValueCents
- src/farmbench/engine/scoring.ts#computeNav#scoreFarmRun
- src/farmbench/tools/registry/observability.ts#get_field_status
- src/farmbench/engine/state/invariants.ts#assertStateInvariants

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- No new finding unique to this stage.
