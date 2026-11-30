# Findings and fixes — Corn early hybrid (`corn_early`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### CE-03 — Provisional RMA profile contradicts the 'non-RMA' claim (Medium)

**Evidence (source-verified).** `calibrated-finance.ts#RMA_CROP_PROFILES.corn_early:148` exists with `finalPlantingDay:155` as a provisional alias profile, and `timing-curves.ts#FINAL_PLANTING_DAYS:952-961` merges all RMA profiles, so prevented-planting coverage is available.

**Exact fix.** Update the design/prompt text to 'provisional RMA alias profile', or remove the alias in `calibrated-finance.ts#RMA_CROP_PROFILES.corn_early` if non-RMA is intended.

**Positive regression scenario.** A timely prevented-planting claim on `corn_early` resolves against day 155.

**Negative regression scenario.** Planting after day 155 yields `void_uninsured` unless explicitly overridden.

### CE-04 — −8-day maturity claim is a catalog GDD delta, not an RM-day field (Low)

**Evidence (source-verified).** `corn_early.json:4-9` has 1,250 GDD vs corn 1,425 (−175); `varieties.ts` gives `corn_early_95rm` 92 RM-days vs `corn-95rm` 95 (−3). No `maturityDaysEarlier:8` field exists.

**Exact fix.** Publish the advantage as the 175 C-day catalog delta (and −3 RM-day variety delta) in `get_crop_guide`, or add a dedicated `maturityDaysEarlier` catalog field.

**Positive regression scenario.** The guide reports the GDD and RM deltas without conflating them.

**Negative regression scenario.** A test asserting `relativeMaturityDays === 87` fails against current data.

### CE-05 — Published magnitudes carry `confidence: low` provenance (Low)

**Evidence (source-verified).** `catalog/data/crops/corn_early.json:73-102` marks magnitudes `estimate`/`fs25_reference` with `confidence: low`.

**Exact fix.** Keep provenance surfaced in `get_crop_guide`.

**Positive regression scenario.** The guide returns the provenance band alongside the number.

**Negative regression scenario.** A test treating the ceiling or price as calibrated fails against the metadata.

## Resolved since the prior audit

- **CE-01 — `storage_sensitive` flag ignored by engine mirror** — closed by `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS:250-261`. Mirror includes `corn_early`; catalog validation and consumers apply the multiplier.
- **CE-02 — Hybrid inherited full-season corn planting slopes** — closed by `engine/timing-curves.ts#PLANTING_SLOPES.corn_early:44-49`. Distinct row: `optimalDay:115`, `lossPerDayEarly:0.004`, `lossPerDayLate:0.012`, `minSoilTempC:10`; `TIMING_CROP_ALIASES:190` is empty.
- **Advisory legacy stress helper — Legacy helper assumed authoritative** — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. Live in observation/view/tool paths.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
