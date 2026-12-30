# Gate 4 — Propagating

**Verdict: PARTIAL** (source-verified; runtime not re-probed).

Peach consequences do propagate through real callers: the NAV structure bucket, shared owner-hour capacity, inventory/lien collateral, and `orchard_replant` field history. There is no in-season disease spread path (the only writer is replant succession and the disease stamping helper has zero callers) and no shared machinery/labour coupling beyond the owner-hour cap.

## Trace tuple

- **Public tool / action and schema.** `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `establish_perennial_block`, `remove_perennial_block` — each consumes/charges shared owner hours through `perennialCapacityGate` / `chargePerennialHours`.
- **Registration and availability predicate.** `perennialBlockToolEntries` (`registry/perennial-blocks.ts:140`); the owner-hour gate depends on the `extendedSystems.wellbeing` seam (absent seam → `advisory`, no cap).
- **Handler.** `perennialCapacityGate` (line 44) and `chargePerennialHours` (line 69) wrap the engine calls.
- **Engine mutation.** `wellbeing.workedHoursToday += PERENNIAL_OWNER_HOURS[action]` (establish 4, prune 2, thin 2, harvest 3, remove 2); `OWNER_OPERATOR_BANDS.maxHoursPerDay = 12` (`src/farmbench/catalog/data/labour/labour.json:25`).
- **Scheduler / Night caller.** `structuresWearNight` (finance Night, day%30) writes condition/resale; agronomy Night writes frost stamps.
- **Persisted state.** `PERENNIAL-<fieldId>` structure; `fieldHistory` (≤ 4 entries) with `diseasePressurePct`; inventory lot; `workedHoursToday`.
- **Observation / alert.** `perennialBlockView` / alerts show out-of-window/rejection and owner-hour cap; `get_field_status` exposes the block factor.
- **Recovery action.** Prune clears frost; thin resets load; remove clears the block and leaves a history row.
- **Buyer / disposal gate.** `sellPerennialFruitLot` and `removeBlock` both call `lienSaleGuard(state.programsState?.applications ?? [], …)`.
- **Ledger / NAV settlement.** Structure value in the `structures` NAV bucket (`scoring.ts`); removal relocation to cash; fruit inventory in the inventory bucket (with F3 NAV overstatement on `sample`).
- **Exact source symbols.** `perennialCapacityGate`, `chargePerennialHours`, `PERENNIAL_OWNER_HOURS`, `lienSaleGuard`, `orchardReplantSuccessorPressure`, `blockStructureId`, `structuresWearNight`, `applyStructureConditionWrite`.
- **Evidence class.** source-verified.

## Propagation paths verified

1. **NAV structure bucket.** `PERENNIAL-<fieldId>` is a `structures[]` entry; `collectRawSums` adds `structureNavBasisCents` (`scoring.ts:884`) and `structureWriteDownCents` subtracts the condition write-down into `environmentalQuality`, so holding NAV tracks the worn resale. Forced liquidation applies the `structures` haircut 0.5.
2. **Shared owner-hour cap.** All five paid actions fail with `OWNER_HOURS_EXCEEDED` when `workedHoursToday + requested > 12`, and refund nothing; other systems reading `wellbeing.workedHoursToday` see the same budget (e.g. structures/storage own similarly capped actions).
3. **Fruit lot / lien collateral.** `sellPerennialFruitLot` and `removeBlock` refuse sale under a pledge (`SALE_REQUIRES_LIEN_RELEASE`, `enablingTool: pay_off_lien|release_lien`). Residual gap: `disposePerennialFruitLot` has no lien guard and can be reached from donation/processing before their lien checks (F7).
4. **Successor field use.** `removeBlock` writes a `fieldHistory` row with `cropId: 'peach'` and `diseasePressurePct`; a later `establish_perennial_block` calls `orchardReplantSuccessorPressure` (`perennial-blocks.ts:818`), which uses `ROTATION_PATHOGEN_HOST_GROUPS.peach = 'orchard_replant'` and scales by the recorded disease. A clean removal writes 0 and stays neutral.
5. **Structure wear.** `structuresWearNight` runs every 30th day and rewrites every structure, including orchard blocks, through `applyStructureConditionWrite`.

## Propagation gaps

- **No in-season disease accrual.** `recordBlockDiseasePressure` (`perennial-blocks.ts:789`) has **zero callers in `src/` or `tests/`**. In-season block disease therefore cannot be created by any public tool; replant succession carries only disease already present in seeded state. (`ROTATION_PATHOGEN_HOST_GROUPS.peach` is live only through removal→replant.) F5.
- **No cross-block spread.** Disease pressure is per-block; there is no adjacent-block or shared-tool vector for peach (unlike annual rotation pressure).
- **Owner-hour cap only when `wellbeing` exists.** On a run without the seam, all paid perennial actions are uncapped (`ownerHourGate: 'advisory'`), so the shared-cap propagation is conditional.
- **NAV does not read fruit health.** The `sample` lot sits at full book value in the inventory bucket (F3), so the refused lot does not propagate a write-down into NAV.
