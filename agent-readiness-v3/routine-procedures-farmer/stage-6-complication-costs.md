# Stage 6 — Complication costs

## Intended behavior (lat.md)

Prompt sections 3 and 4: procedures should "roll seeded complications" and a wrong outcome should carry "treatment, withdrawal, and condition costs". `lat.md/livestock-systems.md#Routine procedures` says `applyRoutineProcedure` "rolls a complication on the `husbandry.routine` stream" and appends a bounded record; `lat.md/livestock-systems.md#Disease and health` says `recordTreatment` and withdrawal gate sale; `lat.md/community-welfare.md#Owner work capacity` makes hazardous work produce injury exposure.

## What works now

- **Seeded complication roll is real and deterministic.** `uniform(seed,'husbandry.routine',day, rngPhaseCoordinate(...,'night','routine',herdId), records.length+1)` (`:133-140`), compared to each procedure's `complicationRate` (dehorn 0.06, castrate 0.08, tag 0.01, trim 0.04, dental 0.03). Probe found a `tag_id` complication at a variant seed.
- **The complication is banked and validated.** `HusbandryProcedureRecord.complication` is stored (`src/farmbench/engine/state/herd-state.ts:96-102`) and invariant-checked (`src/farmbench/engine/state/invariants-extra.ts:399-411`).
- **Condition cost is real.** `healthPct` drops 5 on complication via `healthPct + welfareDelta - (complication ? 5 : 0)` (`routine-husbandry.ts:161-169`). Probe: health 100 -> 95, welfare score 80 -> 79.
- **The vet/treatment machinery exists to be reused.** `recordTreatment` (`src/farmbench/engine/livestock-health.ts:32-59`), `withdrawalTicksRemaining` (`:62-70`), `checkLivestockSaleAllowed` (`:88-130`), and `assessTreatmentPrecision` (`src/farmbench/engine/livestock-husbandry.ts:688-838`) are all live and used by the `treat` action.

## What is broken / missing now

- **No treatment is created.** After a complication the probe herd had `treatments: undefined`; `applyRoutineProcedure` never calls `recordTreatment` and never sets a withdrawal (`routine-husbandry.ts:141-170`). A botched dehorn/castration carries no antibiotic course, no withdrawal and no residue test exposure.
- **No extra cash cost beyond the procedure fee.** The only ledger posting for a complicated procedure is the base fee (`:148-156`), identical to a clean one. "Treatment cost" does not exist on this path.
- **No follow-up obligation or alert.** The record has no `followUpDue`/`severity` field; `buildObservation` emits no procedure alert, so the agent is not told that a complication happened beyond the `complication` boolean in `manage_livestock`'s response and the raw record on `inspect`.
- **No owner-hazard coupling.** Hazardous procedures (dehorn/castrate) do not route through `resolveOwnerExposure` (`lat.md/community-welfare.md#Owner work capacity`), so an unguarded dehorn cannot raise owner injury risk. This may be intentional scope, but it means "done-right handling" has no safety dimension.
- **Complication probability is per-attempt, not per-head.** The draw uses `records.length+1` as index, not `herd.head`, so a 100-head dehorn has the same 6% complication chance as a 1-head dehorn while costing 100x more.

## Exact fixes

1. In `applyRoutineProcedure` (`routine-husbandry.ts:140-170`), on `complication === true`: call `recordTreatment(herdId, procedure.id + '-complication', clock.ticks, procedure.withdrawalTicks ?? 48)` and append to `herd.treatments`; post a bounded `veterinary`/`cash` treatment fee (e.g. a new `complicationCostCents` on each procedure) so the ledger reflects the cost; include the treatment id and withdrawal ticks in `ProcedureResult`.
2. Extend `HusbandryProcedureRecord` with `severity`/`followUpDue` and surface a high-severity alert in `buildObservation` naming `manage_livestock action=treat`/`call_vet`; clear it when the withdrawal completes.
3. Scale the complication draw by `herd.head` (e.g. index by `head` or derive probability from head) so large procedures carry proportionate risk; keep it stream-addressed on `husbandry.routine`.
4. Optionally route hazardous procedures through `resolveOwnerExposure` with a published `procedureHazard` band so skilled + guarded handling is observable on `get_owner_status`.
5. Regression tests: (a) complication creates a treatment and withdrawal, (b) sale blocked while withdrawal active, (c) complication posts both fees, (d) large herds have higher expected complications.
