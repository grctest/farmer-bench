# Stage 1 - Soil N pool orientation

## What works (source-verified)

- `get_field_status` publishes soil texture, moisture, temperature, pH and
  organic matter from persisted `SoilState`; `get_nutrient_status`
  (`src/farmbench/tools/registry/observability.ts`, lines 2680-2726) publishes
  nitrate and ammonium kg/ha, denitrification for the tick, drainage mm, the
  season ledger (`seasonMineralizedKgHa`, `seasonDenitrifiedKgHa`,
  `seasonLeachedKgHa`, `processEvents`), `anaerobicGateOpen` (WFPS > 0.6) and
  `enablingTool: 'get_nutrient_status'`.
- `SOIL_NITROGEN_BASELINES` (`src/farmbench/engine/soil.ts` line 103) pins the
  per-texture starting nitrate/ammonium, active organic N, bulk density and
  saturation; `createSoil` seeds from it.
- `soil-test` results become readable after a seeded business-day turnaround
  and can credit nitrate once (`src/farmbench/engine/soil-test.ts#settleSoilTestNitrateCredits`).

## Gaps for an agent

- The field read exposes pools, but not the *loss rates* that will apply today
  (mineralization, denitrification, leaching) before they happen; the agent
  sees the process ledger after the fact (Low).
- No single read joins rain forecast, WFPS and the anaerobic gate into "expect
  N loss tonight" - `get_nutrient_status` shows `anaerobicGateOpen` for the
  settled soil only (Medium, shared with stage 3).

## Verdict

**Exposed and functional**: mineral N, saturation state and season fluxes are
readable with an enabling tool.
