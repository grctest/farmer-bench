# Stage 3 — Equilibrium

**Verdict: works.** Air temperature and humidity really move grain moisture toward a bounded equilibrium, with real quantity/value mutation. **[source-verified]**

**Design intent.** `lat.md/crops.md` and `lat.md/season-workflows.md` expect moisture to respond to ambient air rather than a caller label.

**Current source trace.**
- `drying.ts#aerationEquilibriumMoisturePct` (642-657): `4 + RH×0.18 + (20−temp)×0.02`, clamped [4,35], with input validation.
- `#aeratedMoisturePct` (660-679): `equilibrium + (current−equilibrium)×exp(−exchangeRate×airflowHours)` — exponential approach.
- `aerateGrainLot` (1263-1280) caps airflow at `AERATION_MAX_AIRFLOW_HOURS_PER_CALL = 24` (270), rounds moisture to 0.1%, then updates `quantity` by dry-matter conservation (1301-1306), `grade` via `crop-quality.ts#grainGradeAfterDrying` (1294-1300) and `valueCents` by grade retention (1307-1311). Wet-hour clocks clear when moisture reaches safe levels (`clearWetClockIfDry`, 1327).

**Runtime probe.** EMC at 20 °C/70% RH = 16.6%, at 10 °C/50% = 13.2%; a lot at 18% aerated 24 h toward 12% at 0.1/h ≈ 12.5%. `wetBinSpoilageBu(1000,24,0.001)=24` bu avoided when crossing 14%. **[runtime-probed]**

**What works / gaps.** Physics are live, bounded and state-mutating. A single call is capped at 24 h, so very wet grain needs repeated calls and fan cost with no estimate exposed. **[source-verified]**

**Fix (Low).** Publish `hoursToTarget` in `aerateStorage` data using inverted `aeratedMoisturePct`, so the agent can budget calls/fuel.
