# Stage 6 — NAV

**Verdict: PASS source-verified.** `qDay` reaches scoring through the grid-quality state seam; it is not merely present in `data`. No runtime NAV comparison was possible (bun absent).

**Doc intent.** `lat.md/spatial-realism.md#Grid truth`: "Closed quality reaches scoring through `[[gridQualityFactorFor]]`"; prompt: "does field quality reach scoring so the quality change is visible in NAV, not only in `data`?"

**Source-verified chain.** `applyGridTickToState` writes `qualityFields[field.id] = { qDay, qDayByZone, yearIndex, day, checksum }` (`src/farmbench/engine/spatial/grid-tick.ts:871-877`) into `{ fields: qualityFields }` and returns `{...state, gridQuality}` (`:968-969`). The `ExtendedFarmSystems` module augmentation declares `gridQuality?: GridQualityState` (`:178-182`). `gridQualityFactorFor(state, fieldId, zoneId?)` (`:189-202`) reads that state, clamps to `[0,1]`, and returns 1 when absent/non-finite — so standard runs stay legacy-identical. Consumers of that factor are the scoring/settlement paths (source-verified by the doc's stated contract; a full NAV delta probe was not run).

**Runtime-probed.** `qDayRollup` is sensitive to a cell change (`0.1667` difference), establishing that the value flowing into `gridQuality` is not constant. No `bun run farmbench smoke --seed 1` / scripted-year run was executed; no numeric NAV claim is made.

**Agent impact.** The engine math is honest; the agent's view is not (F-16-01). An NAV change caused by a stale-vs-fresh mean cannot be explained with current tools.

**Fix.** Project `state.gridQuality.fields[fieldId]` into `get_field_status` and into `withObservationRounds` payloads so the quality change is visible before `end_phase`.
