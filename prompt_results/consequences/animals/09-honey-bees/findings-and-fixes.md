# Findings and fixes — honey bees

Counts (this run): **Critical 0 · High 0 · Medium 2 · Low 4.**

Evidence classes: source-verified unless stated. No finding rests on a runtime probe.

## Resolved since prior audit

The prior run in this folder reported `B1`–`B5`. Re-checked against current source:

| Prior id | Disposition | Current evidence |
|---|---|---|
| B1 (Medium) — hive resale ignores taint/mite/residue/queen/standing/withdrawal | **Still open** | `bees.ts#sellHiveColony` (:2101-2169) still refuses only `population <= 0` and `distressed` (`healthPct < 50` from `apiary-quality.ts#colonyDisposalGrade`), then pays raw `entry.valueCents`; `grade` is returned but not priced; no standing/withdrawal check. See HB-01. |
| B2 (Medium) — two divergent drift authorities | **Still open** | Engine `bees.ts#beeDriftExposureFactor` (:204-253) uses wind/standoff/deposition; observation `apiary-quality.ts#driftExposureForPlacement` (:814-821) returns proximity only for `spray_adjacent`, 0 otherwise. See HB-02. |
| B3 (Low) — starvation stops costing health after grace | **Still open** | `bees-winter-storage.ts` still gates the debit on `starvationTicks < starvationGraceTicks` (:77-88); grace is 28 (`bees.ts`:81). See HB-03. |
| B4 (Low) — `assessHiveSiting` never rejects | **Still open (siting half)** | all branches still return `allowed: true` (`apiary-quality.ts`:750-801); the herd-health leg is consumed (`bees.ts`:1273-1274, :1819-1831), so only the refusal gap remains. See HB-04. |
| B5 (Low) — `effectiveHives` ignores queen status | **Still open** | `effectiveHives` (:793-813) still weights only population > 0, health and placement. See HB-05. |

---

## HB-01 (Medium) — Hive resale bypasses honey grade, taint, residue, queen, buyer standing and withdrawal

- **Severity:** Medium.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/bees.ts#sellHiveColony` (:2101-2169);
  `src/farmbench/engine/apiary-quality.ts#colonyDisposalGrade` (:717-743).
- **Why it matters:** a colony with processing-grade tainted honey, a chemical-residue
  violation, heavy mite load or a queenless state but health ≥ 50 sells at full book value.
  The honey outlet would discount or refuse the same truth, so the hive exit is a premium
  laundering path. `lat.md/livestock.md` documents the sale as gated by buyer standing and
  withdrawal, which the code does not do.
- **Exact fix:** price `sellHiveColony` by `colonyDisposalGrade` (apply the honey grade
  multiplier), refuse `chemicalResidueViolation` colonies to `disposeColony`, and refuse
  while a honey treatment withdrawal is active or buyer standing is suspended. Keep the
  high-water id and the reserved-contract refusal.
- **Positive regression:** a healthy A-grade colony sells at `valueCents`; a C-grade
  colony sells at `0.72 ×`; a residue colony is refused with an enabling `dispose_colony`.
- **Negative regression:** a distressed colony is still refused `COLONY_DISTRESSED`; a
  colony reserved by a contract still returns `CONTRACT_REVIEW_REQUIRED`.

## HB-02 (Medium) — Engine and observation use different drift-exposure authorities

- **Severity:** Medium.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/bees.ts#beeDriftExposureFactor`
  (:204-253); `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`
  (:814-821), read by `src/farmbench/engine/observe-views.ts`:2730.
- **Why it matters:** a status view can report zero drift risk for a downwind yard while
  the engine computes non-zero exposure (or a different magnitude), so cause and severity
  in the observation can disagree with the consequence.
- **Exact fix:** make the engine function authoritative and have the observation call it
  with the same wind/placement/field inputs; or label the observation as a coarse band.
- **Positive regression:** for a given wind/placement/field, observation and engine report
  the same exposure class.
- **Negative regression:** a non-`spray_adjacent` downwind yard must not show 0 while the
  engine shows exposure > 0.

## HB-03 (Low) — Starvation stops costing health once the grace window is exhausted

- **Severity:** Low.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`
  (:77-88); `src/farmbench/engine/bees.ts#WINTER_STARVATION_GRACE_TICKS` (:81).
- **Why it matters:** at exactly the grace count no further per-tick debit occurs, so an empty colony can sit until the day-365 / nectar-start assessment. Prolonged mid-season starvation is under-penalised.
- **Exact fix:** continue a reduced per-tick debit after grace, or document that the seasonal assessment is the only post-grace penalty.
- **Positive regression:** a colony starved past grace still loses health each tick until fed.
- **Negative regression:** a fed colony (ETA > 0) takes no starvation debit.

## HB-04 (Low) — `assessHiveSiting` never rejects a hazardous site

- **Severity:** Low.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/apiary-quality.ts#assessHiveSiting` (:750-801).
- **Why it matters:** `stock_route`/`water_point` return `allowed:true` with a priced health penalty; a caller may read `allowed` as a gate when it is advisory.
- **Exact fix:** return `allowed:false` for stock-route/water-point when no stock-proof plan exists, or drop the `allowed` field so it cannot be mistaken for a gate.
- **Positive regression:** a stock-route placement without a plan is refused with a move/plan enabling tool.
- **Negative regression:** a stock-proof yard returns no penalty.

## HB-05 (Low) — `effectiveHives` counts queenless colonies as pollinating hives

- **Severity:** Low.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/bees.ts#effectiveHives` (:793-813).
- **Why it matters:** a queenless colony with population > 0 and decent health still credits pollination, so service can be claimed by a declining colony.
- **Exact fix:** weight by `queenStatus` (0 when queenless) in `effectiveHives`.
- **Positive regression:** a queenright colony counts fully; a queenless one counts 0.
- **Negative regression:** a dead colony (population 0) still counts 0.

## HB-06 (Low) — No apiary fire/spill consequence for colonies or honey lots

- **Severity:** Low.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/species-husbandry.ts#HERD_INCIDENT_SPECIES`
  (:1216-1227) explicitly excludes bees; no apiary honey lot is consumed by
  `consumeHerdIncidentTick` (`grazing.ts`:1083).
- **Why it matters:** a barn/apiary fire or syrup/treatment spill has no effect on colonies or stored honey; the prompt requires the gap to be recorded. (The generic chemical-spill incident may still affect other herds.)
- **Exact fix:** add an apiary/facility incident path that writes colony health/population loss and honey-lot grade/write-down from persisted severity, with paid cleanup; or document the omission as out of scope.
- **Positive regression:** a persisted apiary fire reduces colony health and honey grade with a cleanup action.
- **Negative regression:** an apiary with no incident is unchanged.

## Enhancement summary

| Id | Disposition | Evidence |
|---|---|---|
| B1 | Still open → HB-01 | source-verified |
| B2 | Still open → HB-02 | source-verified |
| B3 | Still open → HB-03 | source-verified |
| B4 | Still open (siting half) → HB-04 | source-verified |
| B5 | Still open → HB-05 | source-verified |
| HB-06 | New | source-verified |
