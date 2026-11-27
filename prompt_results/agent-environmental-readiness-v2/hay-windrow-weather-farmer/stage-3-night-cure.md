# Stage 3 — Night cure

**Verdict: Works.** The shared Night pass dries windrows on the forage stream and charges storage spoilage and combustion independently.

**Design intent.** `lat.md/weather.md#Daily weather` expects nightly weather to move moisture; `lat.md/environmental-systems.md#Environmental readiness integration` expects quality losses to reach scoring.

**Source-verified trace (S).**
- `engine/labor-system.ts#advanceAllLaborNight:693` calls `advanceForageNight(next, clock, seed)` unconditionally in the shared Night pass (no hired-labour prerequisite), immediately before `advanceGreenhouseNight`.
- `advanceCuring` (`forage.ts:396-424`): `drying = max(0,(tMax+tMin)/2−8)×0.45 + (100−RH)×0.12`; `rained = precipMm > 1`; `moisture = clamp(12..90, moisture − drying + (rained ? 9 : 0))`; `quality = max(35, quality − (rained?6:0) − (moisture>30?1:0))`; `status:'ready'` at `moisture <= safeMoistureBandPct[1]`. The cut day itself is skipped (`:442-447`).
- `advanceForageNight:451-539`: stored lots lose `monthlyLossPct × (moisture>22 ? 1.6 : 1) / 100 / 30` kg/day, consumed from inventory; wet bales roll `uniform(seed,'forage.combustion',day,'lot:'+id,1)` against `combustionRiskPct`, burning at most `FORAGE_COMBUSTION_MAX_LOSS_SHARE = 0.2` of the lot with a balanced `losses`/`inventory` posting and `FORAGE_COMBUSTION` notice.

**Runtime probe (R).** Storage loss bands and 0.2 combustion cap read from source; nightly helpers are stateful and were not invoked (no `bun`).

**What works / gaps.** Real state mutation and independent spoilage/combustion settlement on every Night. Gap: combustion requires a persisted `combustionRiskPct` stamped at baling (`:766-779`), so a lot baled just above the safe band face a draw, while a lot baled above the severe threshold is refused outright — correct, but the agent must read `combustionRiskPct` in status to price the risk.

**Fix.** Include `expectedNightlyCombustionLossKg` in `manage_forage status` per lot (Low: `tools/registry-work-order-forage.ts:150-159`).
