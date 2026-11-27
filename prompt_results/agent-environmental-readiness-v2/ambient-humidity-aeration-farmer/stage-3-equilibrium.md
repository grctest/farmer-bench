# Stage 3 — Equilibrium

**Verdict: Works.** Air temperature and humidity really move grain moisture toward an equilibrium value.

**Design intent.** `lat.md/crops.md` and `lat.md/season-workflows.md` expect moisture to respond to ambient air rather than a caller-declared label.

**Source-verified trace (S).**
- `drying.ts#aerationEquilibriumMoisturePct` (`:642-657`): `4 + RH×0.18 + (20−temp)×0.02`, clamped `[4,35]`; validates temp ∈ [-40,60] and RH ∈ [0,100].
- `drying.ts#aeratedMoisturePct` (`:660-679`): `equilibrium + (current−equilibrium)×exp(−exchangeRate×airflowHours)` — exponential approach, not a binary switch.
- `aerateGrainLot` (`:1263-1280`) caps airflow at `AERATION_MAX_AIRFLOW_HOURS_PER_CALL = 24` (`:270`), rounds moisture to 0.1%, then updates lot `quantity` by dry-matter conservation (`:1301-1306`), `grade` via `grainGradeAfterDrying` (`:1294-1300`) and `valueCents` by grade retention (`:1307-1311`).

**Runtime probe (R).** EMC at 20 °C/70% RH = 16.6%; at 10 °C/50% RH = 13.2%. A lot at 18% aerated 24 h toward 12% at rate 0.1/h → 12.54%. `wetBinSpoilageBu(1000,24,0.001)` → 24 bu avoided when crossing 14%.

**What works / gaps.** Physics are live, bounded and state-mutating; wet-hour clocks clear when moisture reaches safe levels (`clearWetClockIfDry`, `:1327`). Gap: a single call is capped at 24 h, so reaching a low equilibrium from very wet grain takes multiple tool calls and repeated fan cost — realistic but an agent must plan it.

**Fix.** Publish a `hoursToTarget` estimate in `aerateStorage` data using `aeratedMoisturePct` inverted, so the agent can budget calls/fuel (Low: `tools/registry/storage.ts#aerateStorage`, `drying.ts#aeratedMoisturePct`).
