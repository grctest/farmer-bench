# Stage 6 — Response

**Question:** do warning-driven actions mutate herd state before damage occurs?

**Source-verified mitigation levers (all persisted seams, not caller flags):**
- Wind-chill: `src/farmbench/engine/livestock-tick.ts:207-220` — `shelterKind` cuts added cold penalty (barn 0.1 → none 1) and mortality; housing tools set `herd.shelterKind`.
- Heat load: `livestock-tick.ts:230-249` — `heatIntakeFactor` re-evaluated with `herd.ventilationAirflowHours`, density ratio from `HERD_HOUSING_CAPS`, and `waterReserveL > 0`; the multiplier is clamped `[0.75, 1.25]` and changes the nightly thermal health term.
- Husbandry intake: `src/farmbench/engine/livestock-husbandry.ts:209-239` — the same persisted ventilation/density/water seams plus sheep shear relief and dairy shelter relief move `heatFactor`/`yieldMultiplier`.
- Water: `src/farmbench/engine/water-operations.ts#checkStockWater` and `heat_trough` write a heated-trough seam read at `livestock-tick.ts:189,205`.

**Assessment:** Responses are real state mutations with next-tick consequences. The warnings are not cosmetic. Caveat: mitigation requires the agent to set structural seams (shelter, ventilation, water) rather than a one-shot "act on warning" tool; `lat.md/livestock-systems.md` documents this persisted-seam pattern.

**Fix (MEDIUM):** attach `enablingTool` hints to `heatDanger`/`coldDanger` observation rows (e.g. `manage_livestock shelter`, `manage_water_ops heat_trough`) so a warned agent knows the one-step response.
