# Gate 5 — Persistent

**Verdict:** Fully functional (source-verified). No code path found that silently clears
a failed sorghum stand, weed seedbank, compaction, pathogen pressure, lot moisture/grade
or debt at tick, phase or year rollover. The consequence is that resolution requires an
explicit recovery action.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `get_field_status`, `get_soil_report`, `get_inventory`, `get_nav_breakdown`, `harvest_field`, `terminate_crop` |
| Registration / availability | `TOOL_REGISTRY`; all read tools phase `*` |
| Handler | `buildObservation` (`observe.ts:5509`); read-only projections |
| Engine mutation | `advanceStandDay` (`phenology.ts:1263`); `advanceFieldCrop` (`crop-completion.ts:1853`); `advanceAllZones` (`crop-zones.ts:911`); `advanceWeedSeedbank` (`soil.ts:1263`); `writeCarryOverFieldMarker` (`crop-completion.ts`) |
| Scheduler / Night caller | `agronomy.ts`; `scheduler/index.ts`; `tick.ts#runTick` (`:83`); year-boundary Night writes field-history marker |
| Persisted state | `field.cropStand` / `field.zones[].cropStand` (including `stage:'failed'`), `fieldHistory` no-yield row, `weedSeedbank`, `compaction`, `soil` nutrient pools, `state.inventory` lots (`moisturePct`, `grade`, `storageQuality`, `wetHoldingHours`, `valueCents`), `ledger`, `finance` (debts/receivables) |
| Observation / alert | `get_field_status` shows failed stage / `deathCause`; `get_inventory` shows lot grade/moisture; `get_upcoming_obligations` shows deadline carry |
| Recovery action | `terminate_crop`, `plant_field replant:true` (not reachable for sorghum — F-03), `spray_field`, `manage_storage dry_batch`/`aerate`, loan repayment |
| Buyer/disposal gate | `settledLotPriceCents` reads persisted grade/moisture; expired/refused lots stay refused |
| Ledger/NAV | `postLedgerEntry`; `computeNav`; `assertStateInvariants` (`state/invariants.ts:256`) |
| Symbols | `advanceFieldCrop` (`crop-completion.ts:1853`), `writeCarryOverFieldMarker` (`crop-completion.ts`), `advanceStandDay` (`phenology.ts:1263`), `advanceZoneTick` (`crop-zones.ts:708`) |
| Evidence class | source-verified; no runtime probe |

## Year-boundary checks (source-derived)

- **Failed/unharvested sorghum stand:** `advanceFieldCrop` does not clear `field.cropStand`
  at day 365; the stand persists and blocks planting via `FIELD_OCCUPIED`
  (`registry-work-order-planting.ts:714`, `field-work.ts:279`). `advanceAllZones` mirrors
  this for zone stands (`crop-zones.ts:911`). No phantom lot or cash is created.
- **Field history marker:** `writeCarryOverFieldMarker` writes a no-yield row at the
  day-365 Night for marked crops; sorghum is not in a dedicated marker set, so its
  carry-over is the persisted stand, not a phantom harvest.
- **Soil and weed legacy:** `weedSeedbank` and `compaction` persist; compaction relieves at
  ×0.999 on dry Nights and via tillage only.
- **Lot condition:** `storageQuality.storedDay`/`storedYearIndex` and `grade` persist across
  the year boundary; `grainGradeAfterStorageDays` continues aging on the 1.5× clock for
  `storage_sensitive`.
- **Debts and receivables:** `ledger`/`finance` persist under `postLedgerEntry`; no reset
  branch found.
- **No silent reset:** the only `cropStand` removal paths are explicit
  `terminate_crop` (`crop-completion.ts` terminate branch) and perennial stand-life
  retirement (not applicable to annual sorghum).
