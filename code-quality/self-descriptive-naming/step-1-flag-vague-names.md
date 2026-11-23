# Step 1 — Flag vague names

Spec §3.1 asks for single letters, abbreviations, `data`, `info`, `value`, `flag`, `temp`, and `result`-style names whose role is not obvious at the declaration. This document records what the greps found and which candidates survived verification; the ranked fixes are in [findings-and-fixes.md](findings-and-fixes.md).

## What was searched

- `\b(let|const|var)\s+[a-zA-Z]\s*=` across `src/farmbench/**` — 10 single-letter locals.
- `\b(let|const|var)\s+(data|info|temp|tmp|flag|val|res|obj|out|ret|result|value|stuff|thing|foo|bar)\b` — 100+ matches (truncated); the majority are idiomatic `const result = invokeTool(...)` / `statement.run(...)` return holders whose role is clear from the immediately preceding expression.
- `function\s+\w*(process|handle|do|util|helper|misc|calc)\w*\s*\(` and `^(export )?function (handle|do|process|...)\w*\(` — 70+ matches; most are domain verbs (`processValueAddedBatch`, `processHarvestLot`) that already name the effect.
- Biome's own `noShadow` warning ("Consider renaming this variable. It's easy to confuse the origin of variables if they share the same name") fires 295 times in the current tree — a naming signal, though mostly in benchmarks and tests rather than the simulation hot path.

## Candidates kept

### High-value: single letters that hide a unit or scale

- `src/farmbench/engine/scoring.ts:280,287,294` — `const n`, `const p`, `const k` are **normalized N/P/K sufficiency ratios** (`bounded(soil.nitrogenKgHa, …) / SOIL_N_REFERENCE_KG_HA`), not nutrient masses. They feed `factor` at `:305`, which prices every field's soil into NAV. A reader coming from `soil.nitrogenKgHa` can easily assume `n` is kg/ha. See F-01.
- `src/farmbench/engine/imagery.ts:55-59` — `ImageryValues.vigour`, `.moisture`, `.nitrogen` are dimensionless `0..1` indices (`:128-149` clamps to `[0,1]`; moisture is `soil.waterMm / 100`, nitrogen is `nitrateNitrogenKgHa / 100`), but the bare words invite a percent or physical-unit reading. See F-02.

### Medium-value: single letters in formulas and thresholds

- `src/farmbench/engine/calibrated-livestock.ts:149-150` — `const b = 0.2`, `const c = 0.0035` are Wood's lactation shape/decay parameters (`Y(t) = a·t^b·e^(-c·t)`, doc at `:138-142`). Meaningful to a dairy modeller, opaque to everyone else. See F-07.
- `src/farmbench/engine/calibrated-finance.ts:455` — `const t = CALIBRATED_LENDERS.denialTriggers`; `t.minWorkingCapitalRatio` at `:465`. `t` is just "triggers". See F-10.
- `src/farmbench/engine/livestock-depth.ts:270` — `const v = windKmh ** 0.16` is the NWS wind-chill wind term (`:262-271`). See F-10.
- `src/farmbench/engine/weather.ts:213-216` — `let z = state` is the splitmix32 mixing word (doc at `:199-205`). See F-10.
- `src/farmbench/validity/performance.ts:285` — `const p = percentiles(samplesMs)`. See F-10.

### Medium-value: `result`-style function name

- `src/farmbench/validity/exploits.ts:330-346` — `function result(...)` with a doc comment that is literally `/** Result. */`. It builds an `ExploitResult` and computes `marginHeld`; 17 call sites at `:436-521`. This is both a vague name and a comment that merely restates it — exactly the case `CONTRIBUTING.md` says to **enrich, not delete**. See F-04.

### Low-value / deliberately not flagged

- Generic utility parameters named `value` in `core/money.ts:14,58,180,194` and `core/units.ts:72,77,180,194,208` are accompanied by a `name` argument used in error messages and by a one-line purpose comment; renaming them would add noise without preventing misuse.
- `const result` return holders (`dispatcher.ts:851`, `season/orchestration.ts:340`, `snapshot-storage.ts:80`, etc.) and `const data` at `dispatcher.ts:853` / `runner/personas.ts:168` are scoped to a few lines and derived from an obviously named call; they are not misusable at a distance.
- `const temp` in `persistence/atomic-write.ts:18,51` is a temporary file path and is idiomatic.

## Effect on the reader

The dangerous cases are the ones where the short name competes with a longer, differently-scaled sibling: `n/p/k` versus `nitrogenKgHa`, and `moisture` (0..1 index) versus `relativeHumidityPct` / `soil.waterMm` elsewhere in the same codebase. Those are proposed for rename; the rest are cosmetic and grouped into one Low finding.
