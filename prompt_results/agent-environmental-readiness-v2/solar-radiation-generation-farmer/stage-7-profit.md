# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward high-radiation years and punish low ones?

## Design intent

`README.md` and `lat.md/validity-evidence` describe a published fixed-seed reference year; `lat.md/agent-readiness.md#Environmental-effect prompts` says the environmental audits ask whether a mechanic reaches NAV and a profitable year.

## What works (exposed + reachable + functional)

- Energy settlement and export posting reach cash and NAV through the ledger (`diversified-enterprises.ts:752-764`, `power-system.ts#settlePowerExport:390-402`), and energy structures enter `scoring.ts#collectRawSums` via `state.structures[].resaleValueCents` (`:388-389`). So an agent that converts and settles can move NAV.
- The committed reference artifact `docs/reference/scripted-year-baseline.json` records seed 1 −470,673 c, seed 2 +883,993 c, seed 3 +1,511,275 c; the published `profitable` flags are checked bidirectionally against recomputed profit. There are real, seed-dependent outcomes to compare.

## What is broken / missing for an AI agent

- **No fixed-seed run exercises solar.** The scripted driver's energy scenario `energy_biogas_ecosystem_credits` (`src/farmbench/runner/scripted.ts:1177-1197`) only calls `build_digester` and `settle_biogas_revenue`; it never converts a field or calls `settle_energy_contracts`. The reference driver is crop/layer based.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES` (`:6-12`) covers `structure_condition`, `soil_fertility`, `compaction_stone`, `standing`, `honey_grade` — **no solar/radiation lens** and no high-vs-low radiation counterfactual.
- Even if a solar driver were added, stage 5's seed mismatch means it could not show radiation-dependent profit until `runConfig.weatherSeed` is published.
- No CLI driver id for a solar year exists (`src/farmbench/cli/commands/run.ts` drivers are `noop_loop`, `scripted_farm_year`, `ai`).

## How to fix

- Add a `solar_year` scripted/scenario driver that converts one field and calls `settle_energy_contracts` plus `settle_power_export` on seeds 1-3, and publish its profit in the reference artifact with paired high/low-radiation arms.
- Add a `solar_radiation` lens to `ENVIRONMENTAL_LENSES` whose careful/control arms vary the settlement weather seed and assert `carefulNav > controlNav`.
- Publish the run seed (stage 5 fix) before claiming a radiation-consequential year.
