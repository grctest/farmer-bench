# Stage 6 — Yield factor mechanics

## Scope

Verify `perennialBlockFactor`: base `0.25 + age/(bearingAgeYears×1.5)`;
unpruned ×0.85; overload `×(1 − min(0.25, (load−target)×0.005))`; biennial
`×(1 − biennialStrength=0.12)` only when last > mean over **non-advisory**
history; noise ×(0.97 + noise×0.03); clamp [0.6, 1.2]; round 1e-3. Confirm every
term is consumed in `agronomy.ts` and persists on the block.

**Verdict: pass.** Every published term matches the code, is applied in order,
and reaches the only real settlement consumer (`harvestBlock`). The agronomy
call site multiplies the same factor for any field that also has an annual
stand; a dedicated block field has no stand, which is documented.

## Evidence matrix

| Term | Result | Evidence class | Evidence |
|---|---|---|---|
| Base `0.25 + age/(bearingAgeYears×1.5)` | pass | source-verified | `perennial-blocks.ts:1474-1475` — `age = max(1, yearIndex − establishedYearIndex + 1)`; `factor = 0.25 + age / (bearingAgeYears × 1.5)` |
| Unpruned ×0.85 | pass | source-verified | `:1482` — `lastPruneSeasonStartYear(...) !== pruneSeason` → `factor *= 0.85` |
| Overload penalty `×(1 − min(0.25, (load−target)×0.005))` | pass | source-verified | `:1484-1486` — fires only when `load > target`; `target = 60` for peach |
| Biennial `×(1 − 0.12)` only when last > mean of non-advisory, non-skipped history | pass | source-verified | `:1496-1504` — `history = yieldHistory.filter(entry => entry.advisory !== true && entry.skipped !== true)`; `if (biennialStrength > 0 && history.length >= 2)` and `last > mean` → `factor *= 1 - profile.biennialStrength` (0.12 for peach) |
| Noise `×(0.97 + noise×0.03)` | pass | source-verified | `:1505-1512` — `rngPhaseCoordinate(yearIndex, 'night', 'perennial', field.id)` and `uniform(seed, 'agronomy.yield_noise', day, phase, 0)`; `factor *= 0.97 + noise * 0.03` |
| Clamp `[0.6, 1.2]` and round 1e-3 | pass | source-verified | `:1513` — `Math.round(Math.max(0.6, Math.min(1.2, factor)) * 1000) / 1000` |
| Additional persisted terms (frost/disease) | pass (documented) | source-verified | `:1489-1492` frost injury `×(1 − min(0.5, injuryPct/100))`; `:1495` `perennialBlockHealthFactor(blockStandHealth01(block))` (`crop-quality.ts:2775`, 0.85..1.0) |
| Consumed by `harvestBlock` | pass | source-verified | `perennial-blocks.ts:1003` — `qualityFactor = perennialBlockFactor(field, clock, seed)`; used for `quantityLb` (`:1007-1015`), `grade` (`:1016-1022`), `gradeFactor` (`:1022-1023`), `unhaircutValueCents` (`:1024-1026`), `lot.valueCents` and the `recordBlockYield` score (`:1027`) |
| Consumed by `agronomy.ts` | pass | source-verified | `agronomy.ts:1880` multiplies `physicalQualityRaw` by `perennialBlockFactor(stampedField, context.completedClock, seed)`; the night frost-injury stamp is carried into the field state at `agronomy.ts:2115-2121` |
| Persisted on the block | pass | source-verified | the factor's inputs persist: `lastPruneSeasonStartYear`, `cropLoadPct`, `frostInjuryPct`, `diseasePressurePct` and the bounded `yieldHistory`; the realized score is stored by `recordBlockYield` |
| A pure block field has no annual stand | pass (documented) | source-verified | `lat.md/crops.md:148` states the dedicated block has no `CropStand`, so `harvestBlock` is the single settlement consumer and `perennialQualityFactorForField` exposes the same factor for field reads (`perennial-blocks.ts:1835-1845`) |

## End-to-end trace

| Trace element | Value |
|---|---|
| Public tool / action | not directly callable; consumed by `harvest_perennial_block` (order 150.5) and exposed read-only by `get_field_status` (`perennialQualityFactor`) |
| Schema | n/a |
| Availability predicate | n/a |
| Handler | `harvest_perennial_block` → `harvestBlock` |
| Engine mutation | pure factor; the harvest writes the lot, grade, value and `yieldHistory` score |
| Scheduler / Night caller | `agronomy.ts:1880` per-tick pass (for fields that carry a stand); `agronomy.ts:2115-2121` carries the Night frost-injury stamp |
| Persisted state | `block.yieldHistory[].score` (bounded to 4), `cropLoadPct`, prune season stamp, frost/disease stamps |
| Observation / alert | `perennialQualityFactor` on `get_field_status` (`observability.ts:611-615`); block `standHealthPct`, `diseasePressurePct`, `frostInjuryPct` |
| Ledger / NAV settlement | quantity/value feed the fruit lot's value, and therefore inventory NAV and sale cash |
| Key symbols | `perennialBlockFactor`, `perennialQualityFactorForField`, `perennialBlockHealthFactor`, `blockStandHealth01` |

## Notes

- Growth ordering: age → prune → load → frost → disease → biennial → noise →
  clamp. There is no term omitted from the prompt.
- The clamp at 0.6 makes the juvenile-year penalties (stage 4) absorbing, and
  the 1.2 ceiling makes the math conservative by construction.

## Evidence classes

- source-verified: every row above.
- runtime-probed: none.
- committed-artifact: `tests/unit/engine/perennial-blocks.test.ts`; not re-run.
