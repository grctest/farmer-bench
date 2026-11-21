# Stage 4 — Header and rocks

## Intended behavior

`lat.md/crop-operations#Crop operations#Harvest losses and field history` says `headerMismatchOutcome` applies a wrong-header loss and `rockIngestionOutcome` posts damage and downtime; a compatible header loses nothing, a mismatched header shells/cracks grain (18% field loss + 5% dockage), and rock without a trap causes a damage bill plus 2 downtime days. The prompt §3 expects wrong headers and rocks to be punished through saleable bushels, and §4 names these symbols plus `headerCoversCrop`.

## What works now

- Compatible headers are reachable and validated. `harvest_field` checks `headerId` scope via `headerCompatibilityForCrop` (`src/farmbench/tools/registry-work-order-harvest.ts:108-138`); activation rechecks the bound header's `crop_scope` (`src/farmbench/tools/registry-work-order-activation.ts:561-647`); `configure_machine` can bind a header (`src/farmbench/tools/registry/machinery-configure.ts:90-138`). Probe: `corn_header_8row` passed for corn.
- `headerCoversCrop` (`src/farmbench/engine/machinery.ts:359-364`) and the catalog `crop_scope` table define compatibility; a self-propelled root lifter is accepted as a fallback for root crops (`registry-work-order-activation.ts:624-646`).
- Rock pricing helpers exist and are invoked: `rockIngestionOutcome` (`src/farmbench/engine/harvest.ts:278-289`) is called at `crop-completion.ts:874-878`, and a stony-field damage bill posts for stone-sensitive crops (`:1081-1110`).

## What is broken or missing now

- **Wrong header is a hard rejection, not a loss (N-01, High).** Both creation (`registry-work-order-harvest.ts:126-137`) and activation (`registry-work-order-activation.ts:598-622`) return `IMPLEMENT_INCOMPATIBLE` when the header's scope excludes the crop. `headerMismatchOutcome` (`:245-259` of `harvest.ts`) is called only to fill `mismatchLossPct`/`mismatchDockageCentsPerBu` **in the rejection data** — no loss is applied because no work order/lot is created. Probe: `grain_header_20ft` on corn returned `IMPLEMENT_INCOMPATIBLE` with the 18% figure as data, produced zero bushels and no lot. The documented "18% mismatch loss" never reaches settlement; the real punishment is losing the entire harvest unless the agent switches headers.
- **Rock avoidance is inert for grain (N-02, High).**
  - `rockOutcome.downtimeDays` is only attached to `harvestReport.rockIngestionDowntimeDays` (`crop-completion.ts:1014-1016`). No machine availability, `readyTick`, or order progress is changed — it is observability, not downtime.
  - `ROCK_INGESTION_DAMAGE_CENTS = 25_000` (`harvest.ts:262`) is used only as a `> 0` gate at `crop-completion.ts:1081`. The posted bill is `8_500 * stoneLoad` behind `stoneDamageProbability` (`:1095-1109`, `src/farmbench/engine/soil-grading.ts:131-133`) and is wrapped in `STONE_SENSITIVE_CROPS.has(crop.id)` — only `potato` and `sugar_beet` (`soil-grading.ts:119-122`). Corn/soy harvest never posts rock damage.
  - `rockPresent = (field.stoneLoad ?? 0) > 0` (`crop-completion.ts:877`), but `stoneLoad` is absent from `get_field_status` and only appears in a planting warning (stage 1). The agent cannot detect rock risk at harvest.
  - `rockTrapEngaged` is parsed from `effectData` (`src/farmbench/engine/scheduler/work-orders.ts:132`) and read from `harvestMachine?.rockTrap?.engaged` (`crop-completion.ts:875-876`), but **no public tool sets either** — `harvest_field` does not accept `rockTrapEngaged` and `configure_machine` does not write `rockTrap`. The trap lever is unreachable.

## Exact fixes

1. Decide the intended header semantics and make code and docs agree. To implement the documented loss: stop rejecting at `registry-work-order-harvest.ts:126-137` and `registry-work-order-activation.ts:598-622`; instead stamp a `headerMismatch` flag on `effectData`, and in `crop-completion.ts` multiply lot quantity by `1 - lossPct/100` using `headerMismatchOutcome` and apply its dockage to value/grade. To keep the hard gate, delete the loss pricing call and update `lat.md/crop-operations` to say a mismatched header is refused.
2. Make rocks bite for grain: in `crop-completion.ts:1081-1110`, stop gating the damage bill on `STONE_SENSITIVE_CROPS`; post `rockOutcome.damageCostCents` (or a calibrated per-stone amount) whenever `rockPresent && !trapEngaged`. Apply `rockOutcome.downtimeDays` to machine availability (`readyTick`) and pause the order, not just the report.
3. Expose `stoneLoad` in `get_field_status` and add `rockTrapEngaged` to `harvest_field` arguments plus a `configure_machine` action that writes `machine.rockTrap.engaged`.
