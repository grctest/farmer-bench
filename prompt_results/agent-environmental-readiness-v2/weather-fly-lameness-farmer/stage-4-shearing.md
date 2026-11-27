# Stage 4 — Shearing

**Question:** does shearing actually deliver heat and fly relief via `shearReliefActive` and `SHEAR_HEAT_RECOVERY_SHARE`?

**Design intent:** `lat.md/livestock-systems.md:41-45` says `shearingYield` and `shearReliefActive` credit wool and heat relief.

**Source-verified constants and wiring:**
- `src/farmbench/engine/livestock-husbandry.ts:1594` `SHEAR_HEAT_RELIEF_MONTHS = [6,7,8]`; `:1597` `SHEAR_RELIEF_DAYS = 120`; `:1600` `SHEAR_HEAT_RECOVERY_SHARE = 0.5`.
- `src/farmbench/engine/livestock-husbandry.ts:1616-1626` — `shearReliefActive(herd, clockOrdinal)` returns true only for `speciesId === 'sheep'` with `care.lastShearYearIndex/lastShearDay` within 120 days.
- `src/farmbench/engine/livestock-husbandry.ts:223-239` — heat intake at ≥32 °C: a shorn ewe recovers half of the intake loss (`effective = 1 - (1-intake)*(1-0.5)`), applied through `heatFactor` and `yieldMultiplier`.
- `src/farmbench/engine/livestock-husbandry.ts:811-820` — shorn sheep fly-strike penalty drops `0.4 → 0.15` and mortality `0.001 → 0`.
- `src/farmbench/tools/registry/animal-care.ts:308,543-550` — `husbandry_task` with `task=shear` records the care ledger and credits `shearingYield` wool; `crop-animal-expansion.ts:391-399` exposes `shear_wool` for the saleable clip.

**Assessment:** Fully live and correctly sheep-gated; both heat and fly legs use the same persisted stamp, so a tool call cannot fake relief. **Note:** the `SHEAR_HEAT_RELIEF_MONTHS` constant (`:1594`) has no consumer in the heat path — relief is keyed purely to the 120-day stamp, so an off-season shear also grants relief. LOW calibration finding: either consume the month band or remove the dead constant.

**Fix (LOW):** gate `shearReliefActive` on `SHEAR_HEAT_RELIEF_MONTHS` when the intent is summer-only relief, or document that relief is stamp-only.
