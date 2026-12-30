# Gate 6 — Observable and actionable

**Verdict: Partially functional** (source-verified).

`get_field_status` is rich and actionable for winter wheat: it publishes
`vernalizationFraction`, `vernalizationSatisfied`, `stageHold` (with
`reason`, `requiredChillingHours`, `chillingHours`), `sproutRiskPct`,
`harvestWindowRunDays`, `yearOffset`, `requiresMultiYear` and the
`harvestHorizonNotice` (enabling tool `season --days 730`). Night alerts cover
flowering heat, standing shatter past maturity, generic leaf-wetness infection
and storage aeration. Three actionable gaps remain: no Feekes/Fusarium
spray-window alert (F4), no vernalization-hold / winterkill / sprout-risk /
unharvested-carry-over alert (F5), and the whole-field DON signal never reaches
the reads (F3).

## Required trace tuple

| Element | Source-verified trace |
|---|---|
| Public tool/action and schema | `get_field_status`, `get_inventory`, `get_storage_status`, `get_soil_report`, `get_observation`; action side `spray_field`, `harvest_field`, `manage_storage`, `season --days 730`. |
| Registration / availability predicate | All read tools are phase `*`; mutation tools use their standard phase predicates. |
| Handler | `observabilityToolEntries` / `observeToolEntries` / `storageToolEntries`; `buildObservation` (`observe.ts`) assembles alerts. |
| Engine mutation | None (read-only); alerts are derived from persisted stand/lot state by `observe-views.ts` and `observe-alerts.ts`. |
| Scheduler / Night caller | `createObservationSystem` runs in `CANONICAL_SYSTEM_ORDER` after `scoring`; alerts are recomputed from persisted truth, no hidden state. |
| Persisted state | `state.notices` (de-duplicated alert notices), `field.cropStand`, `state.inventory` lots, `field.cropQuality`. |
| Observation / alert | `vernalizationFraction`, `vernalizationSatisfied`, `stageHold`, `sproutRiskPct`, `harvestWindowRunDays`, `requiresMultiYear`, `harvestHorizonNotice`; alerts `crop:flowering_heat:<field>`, `crop:standing_shatter:<field>`, `crop:infection:<field>`, `storage:aeration:<lot>`. |
| Recovery action | `spray_field` (missing wheat window alert, F4), `harvest_field`, `manage_storage` (`aerate`/`dry_batch`), `end_day` to the horizon. |
| Buyer / disposal gate | Lot quality reads from `get_inventory` and the sale overlay; whole-field wheat lot lacks `donRiskPct` (F3). |
| Ledger / NAV settlement | Read-only; no ledger posts. |
| Exact source symbols | `tools/registry/observability.ts#observabilityToolEntries`; `engine/observe-views.ts#vernalizationReadout`; `engine/phenology.ts#stageHoldForStand`, `#vernalizationProgress`, `#vernalizationSatisfied`; `tools/harvest-gates.ts#harvestHorizonDaysForCrop`; `engine/observe-alerts.ts` (`crop:flowering_heat`, `crop:standing_shatter`, `crop:infection`, `cropSprayWindowAlert`); `engine/pests.ts#CROP_SPRAY_WINDOWS`; `engine/drying.ts#mycotoxinRiskIndex`. |
| Evidence class | source-verified. |

## Alert inventory for winter wheat (source-verified)

| Signal | Present? | Detail |
|---|---|---|
| Vernalization hold | **No alert** (field-status read only) | `stageHoldForStand` is published in `get_field_status`, not in `state.notices` (F5). |
| Winterkill / frost | **No dedicated alert** | `stage: 'failed'` / `deathCause` visible in `get_field_status`; no Night notice (F5). |
| Wet Feekes / Fusarium window | **No wheat alert** | `CROP_SPRAY_WINDOWS` has `dry_bean`, `sunflower`, `barley`, `potato` — not `winter_wheat` (F4). A generic `crop:infection` fires at pressure ≥0.5 with enabling tool `get_spray_stop_status`. |
| Flowering heat | yes | `crop:flowering_heat:<field>` with heat factor, threshold, projected flowering day, enabling tool `get_field_status`. |
| Standing shatter | yes | `crop:standing_shatter:<field>` at `stage === 'mature'` and shatter ≥5% (high at ≥15%), enabling tool `harvest_field`. |
| Sprout risk | **No alert** | `sproutRiskPct` in `get_field_status` only (F5). |
| Wet bin / aeration | yes | `storage:aeration:<lot>` naming `manage_storage`; wet-holding/grade decay visible in `get_storage_status`. |
| Horizon | yes | `harvestHorizonNotice` (`HARVEST_OUTSIDE_HORIZON`, enabling tool `season --days 730`). |

## Actionability notes

- Each existing alert names an enabling tool that resolves in the phase it is
  needed: `harvest_field` (`*`), `get_field_status` (`*`), `manage_storage`
  (M/A/E), `get_spray_stop_status` (read). No dangling tool references were
  found.
- The missing alerts are the ones that would make F2/F5 recoverable in time:
  the Feekes window alert would let the agent book the head spray that
  `fungicideSprayedAtHead` currently cannot recognise (F2), and a hold/sprout
  alert would surface the shortfall before the window closes.

_Evidence identity: seed 1 (seeds 2/3 repeats), standard ruleset, full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365/730-day horizon; evidence class source-verified._
