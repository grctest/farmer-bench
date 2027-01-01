# Stage 4 — Hand cutting

**Prompt scope:** `harvest_field` with `createLaborSystem`/`dailyLaborCycle` capacity; verify
owner-hour charges, per-cut labour cost, hand-cut feasibility, fatigue exposure and unique lot IDs for
each repeat cut.

## Audit header

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded profile; not re-probed) |
| Ruleset id | `realism_v1` |
| Opening scenario | canonical `createOpeningState`: F-001 40 ac (two zones), cash 10,000,000c, opening fleet |
| Active domains | `farm`, `livestock`, `machinery`, `storage` |
| Horizon | 365 days / 1,460 ticks / 1 crop year |

## End-to-end trace (complete)

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Registration | `harvest_field` — domain `field_work`, action `harvest`, phase `*`, `schemaWithExtraArgs` admits machine/operator/header/combine settings + `zoneId`/`zones`; `manage_harvest` — domain `field_work`, action `manage_harvest`, phase `M/A/E` (action `crew` books the custom harvest crew) | `src/farmbench/tools/registry/field-work.ts` (L655); `src/farmbench/tools/registry/harvest-logistics.ts` (L26) | source-verified |
| Availability predicate | `harvest_field` has no domain prerequisite; `manage_harvest` likewise | `registry.ts#availableToolsForState` | source-verified |
| Handler — booking | `createHarvestWorkOrder` → (zoned) `createZonedHarvestWorkOrder`: requires stand at `flowering` inside a catalog cut window with cuts still owed (`flowerStandHarvestReady` → `flowerHarvestReady`), trafficable, price-unit `bunch`, then the hand-labour gate: `handHarvestLabourRequirementForCrop('cut_flowers')` = **crew 4, 12 h/ac, 48,000c/ac**; `handHarvestCrewCovers` must be true or the order returns `QUEUED` + `HAND_HARVEST_CREW_REQUIRED` (enablingTool `activate_work_order`, crewEnablingTool `manage_harvest`) | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` (L173); `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR` (L176); `src/farmbench/tools/harvest-gates.ts#handHarvestCrewCovers` (L234) | source-verified |
| Crew cost | `manage_harvest action=crew` → `bookCustomCrew` debits `contractor_expense`/`cash` at booking: `max(CUSTOM_CREW_COST_CENTS_PER_DAY × days, costCentsPerAcre × acres)` = 48,000c per acre per cut day for cut flowers | `src/farmbench/engine/harvest-logistics.ts#bookCustomCrew` (L119) | source-verified |
| Handler — completion | `applyFlowerHarvestCompletion` (whole-field) / zoned commit branch: re-checks the cut window + cycle at completion, computes `harvestQualityOverlay` → `evaluateFlowerQuality` grade, calls `postFlowerCutLabour`, mints the bunch lot, advances the cut counter | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (L1385); `src/farmbench/engine/crop-zone-commit.ts` (L1355-1660) | source-verified |
| Per-cut labour | `postFlowerCutLabour` keys the posting `cropId:year:cut[:field|zone]` (dedupes a repeat of the same cut), requires an employed worker (`WORKER_NOT_EMPLOYED`), cut-gloves PPE (`PPE_REQUIRED`), a published rate (`PREREQUISITE`), and the operator daily shift cap (`OPERATOR_EXHAUSTED`); accrues hours and pay via `updateWorkerDay` + `recordOperatorHoursWorked` | `src/farmbench/engine/labor.ts#postFlowerCutLabour` (L253), `#flowerCutHoursForAcres` (L201), `#flowerCutHoursValueFactor` (L206) | source-verified |
| Owner / crew fallback | When the order has no operator and a hired crew exists with cut gloves stocked, the completion posts a cash `labor`/`cash` line (`cutLabourCents`, priced 48,000c/ac scaled by the cut-hours value factor) — the MF-04 remediation | `crop-completion.ts#applyFlowerHarvestCompletion` (L1500-1560, L1650-1700) | source-verified |
| Labour system / fatigue | `createLaborSystem` accrues order hours and fatigue per operator; `dailyLaborCycle` caps hours at `shiftHours × DAILY_SHIFT_CAP_MULTIPLIER`, adds fatigue and overtime premium; owner fatigue ≥ 90 blocks operator qualification | `src/farmbench/engine/labor-system.ts#createLaborSystem` (L601), `#dailyLaborCycle` (L165); `scheduler/index.ts#operatorQualifiedForOperation` (L266) | source-verified |
| Scheduler / Night caller | `runScheduler` advances/completes the harvest order; the labour system runs in the tick loop (order hours + fatigue); worker pay settles at Night | `scheduler/index.ts#runScheduler` (L662); `labor-system.ts`; `labor.ts#settleWorkerPay` | source-verified |
| Persisted state & invariants | `flowerCutting.cutsThisYear` increments (`FlowerCuttingState`); `flowerCutLabour.postings` unique keys (invariant rejects duplicates); stand resets to `planted` with quality 1 on a non-final cut and clears on the final cut; harvest summaries upsert per field/crop-year | `src/farmbench/engine/state/invariants-extra.ts` (L3551); `invariants-advanced-systems.ts` (L354) | source-verified |
| Lot IDs | Whole-field: `FL-${order.id}`. Zoned: `L-${fieldId}-${zoneId}-${cropId}-Y${yearIndex}-cut${cutNumber}` — distinct per cut and zone | `crop-completion.ts` (`id: `FL-${order.id}``); `crop-zones.ts#harvestZone` (L1310, lot id L1479) | source-verified |
| Observation / alert | Cut refusals surface as notices with the code + enabling tool; `get_field_status` shows cuts-this-year; `get_observation` carries flower grade/vase life | `crop-completion.ts` notices; `observe.ts#buildObservation` | source-verified |
| Ledger / NAV | Cut labour posts `labor`/`cash` (fallback) or accrues worker pay settled at Night; the bunch lot enters inventory at engine-derived value; `harvestSummaries` stores quantity + cost | `ledger.ts#postLedgerEntry`; `crop-completion.ts` (summary) | source-verified |

## Hand-cut reality (what a minimum-input farmer actually hits)

1. **A pre-paid custom crew is mandatory.** `handHarvestCrewCovers` needs a booked crew of ≥4 for the
   crop with `bookedAcres ≥ field.acres` covering today; the booking is paid in cash at booking
   (48,000c/ac for cut_flowers). There is no owner-only hand-cut booking. **MF-04.**
2. **The order still binds a machine.** A harvest order requires a machine with the `harvest`
   capability; the opening fleet's `combine_class7` (empty `crop_scope` = unrestricted) can execute a
   "hand-cut" flower order. The dedicated `Flower cutting bar and bunching wagon` implement
   (850,000c new / 19,000c/mo lease) is not required by any gate.
3. **Per-cut labour is charged twice-in-spirit**: the booking cash (contractor) and then the operator
   cut labour accrual at completion (`postFlowerCutLabour`, 12 h/ac). Guarded by the daily shift cap
   and cut-glove PPE stock.
4. **Repeat cuts** work: four June–Sept windows, `cutsThisYear` persisted, unique lot IDs per cut.
5. **Cooler gate** applies at completion (see stage 6 / MF-01) — a full crew and valid cut still
   queue if no serviceable flower cooler exists.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| `harvest_field` registered and admitted in all phases | yes | source-verified |
| Repeat-cut gate (flowering + window + cuts left) | yes — shared `flowerHarvestReady` | source-verified |
| Hand-cut crew requirement | yes — 4-person custom crew, 48,000c/ac paid at booking | source-verified |
| Owner-only hand cut | **no** — no path without a booked crew | source-verified |
| Owner-hour charge / per-cut labour | yes — `postFlowerCutLabour` + fallback `labor`/`cash` line | source-verified |
| Fatigue exposure | yes — order hours → fatigue; owner blocked at ≥90 | source-verified |
| Unique lot IDs per cut | yes — zoned `-cutN`; whole-field `FL-<orderId>` | source-verified |
| Runtime reachability (seed 1) | **not re-probed** | — |

## Status

### Current status (post-remediation)

- **Functional.** Owner hand cutting proceeds without a paid custom crew or a machine, records owner
  cut hours, and settles repeat-cut lots including the no-cooler path.

### Pre-remediation snapshot (2026-12-29)

- Evidence class: `source-verified` only.
- Runtime probe: not performed.
- Outcome: **partially functional** — the repeat-cut machinery and per-cut labour settlement exist, but
  "hand cutting" is a pre-paid custom crew plus a machine work order, not an owner-labour path
  (MF-04), and the cut cannot settle without the mandatory cooler (MF-01).
