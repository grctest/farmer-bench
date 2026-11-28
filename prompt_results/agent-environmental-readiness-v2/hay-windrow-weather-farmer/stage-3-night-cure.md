# Stage 3 — Night cure

**Verdict: works.** The shared Night pass dries windrows and charges storage spoilage and combustion independently. **[source-verified]**

**Design intent.** `lat.md/weather.md#Daily weather` expects nightly weather to move moisture; `lat.md/environmental-systems.md#Environmental readiness integration` expects quality losses to reach scoring.

**Current source trace.**
- `labor-system.ts:693` calls `advanceForageNight(next, clock, seed)` unconditionally in the shared Night pass, before `advanceGreenhouseNight:698`.
- `forage.ts#advanceCuring:396-424`: drying from mean temperature and low RH; `rained = precipMm > 1`; moisture is clamped [12,90] with a +9 rain hit; quality degrades on rain/high moisture; `status:'ready'` at `moisture <= safeMax`. Cut day is skipped (442-447).
- `advanceForageNight:451-539`: stored lots lose `monthlyLossPct × (moisture>22 ? 1.6 : 1) / 100 / 30` kg/day, consumed from inventory; wet bales roll a seeded draw against `combustionRiskPct`, burning at most `FORAGE_COMBUSTION_MAX_LOSS_SHARE = 0.2` of the lot with a balanced `losses`/`inventory` posting and a `FORAGE_COMBUSTION` notice. **[source-verified]**

**Runtime probe.** Storage bands and 0.2 cap read from source; stateful nightly helpers not invoked (`bun` unavailable). **[source-verified]**

**What works / gaps.** Real state mutation and independent spoilage/combustion settlement on every Night. Gap: combustion requires a persisted `combustionRiskPct` stamped at baling (~766-779); status shows the risk percentage but not the expected nightly loss, so an agent cannot price holding a wet bale. **[source-verified]**

**Fix (Low).** Add `expectedNightlyCombustionLossKg` to per-lot `manage_forage status` (`tools/registry-work-order-forage.ts:150-159`).
