# Consequence audit - fish pond (`fish` enterprise)

Source-first refresh of the bounded aquaculture chain: skipped care / bad ration / drought / low
oxygen / disease -> daily mortality and stalled growth -> survival and grade loss -> harvest work
order -> sale refusal or discount, disposal debt and year-boundary carry-over.

## Scope

- `fish` is **not** an `ANIMAL_ID`: `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` and
  `#ClosedAnimalIdSchema` reject it. It is an enterprise/product id implemented in
  `src/farmbench/engine/animal-enterprises.ts` with work-order `cropId: 'fish'`.
- Pond ids are generated (`POND-<yearIndex>-<n>`); fish lot ids at harvest are
  `FISH-<pondId>-<year>-<day>`; both come from persisted state.
- Upkeep: build on an owned matching field, stock within season and per-acre cap, care with
  ration, water supply, aeration, treatment, repair. Sale: `sell_fish` is the sole lawful outlet.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`/`3` specified, not executed |
| Ruleset | `standard` (prompt default). Source note: `resolveRunConfig` resolves `realism_v1`; weather/drought seams matter more there |
| Opening scenario | canonical; no pond at opening |
| Observability / detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 (one grow-out cycle); 730 for pond carry-over |

No runtime probe was authorized.

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed: none**, **historical**.
A helper or notice without a caller is not an implemented consequence.

## Overall verdict

**Partially functional.** Technical support: **partial**. Economic support: **partial**.

Strengths (source-verified): ponds are capital structures on owned fields with a pond cap
(`buildFishPond`, `MAX_FISH_PONDS` 20, `POND_CAPITAL_CENTS_PER_ACRE` 400,000); stocking enforces
season, per-acre cap and single-stock (`stockFishPond`); the Night settlement computes water
allocation from rights/wells/drought, oxygen, disease, mortality, growth, structure wear and
mortality disposal debt (`advanceAquacultureNight`); oxygen and disease alerts have paid recovery
(`pondOxygenPct`/`POND_OXYGEN_ALERT_PCT` 60, `aerateFishPond` 800c, `treatFishPond` 1200c,
`repairFishPond` 400c/point, `pondDiseasePressure`/`POND_DISEASE_ALERT_PCT` 50); harvest requires
an active matching work order and stamps a graded lot; `fishGrade`/`FISH_GRADE_MULTIPLIER` and
`fishLotConsumptionBlock` gate grade-C lots; `sell_fish` applies `fishLienSaleGuard`.

Gaps: the engine `sellFish` (exported publicly) does not apply the lien guard that the tool
wrapper applies (FP-01); `DEAD_FISH_NOT_SALEABLE` is not backed by any persisted dead-lot grade and
instead fires on a zero-quantity lot (FP-02); no pond-fire consequence exists beyond the spill
quote (FP-03). No runtime pond cycle was executed, so gate 10 is not verified.

## Coverage caveats

- No runtime evidence; seeded mortality, water shortage and prices are not claimed.
- `FISH_GRADE_MULTIPLIER` is distinct from the general `GRADE_MULTIPLIERS`; the honey
  `buyerChannelGate` is not transferred to fish.
- Prior fish audit findings are historical leads only.
