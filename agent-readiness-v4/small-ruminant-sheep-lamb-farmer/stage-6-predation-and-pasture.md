# Stage 6 — Predation and pasture (v4)

**Works.** `manage_predation` install documents all control ids and the permit rule (`src/farmbench/tools/registry/predation.ts:29`, N2 FIXED). Overstocking now reduces health and increases mortality (`src/farmbench/engine/livestock-tick.ts:247-257,591-594`, F9 FIXED), and `rotate_pasture` honours the 21-day rest and 8 cm residual (`src/farmbench/tools/registry/housing.ts:383-439`).

**Broken.** Rotational grazing is a dead branch: `check_rotation`/`graze_paddock` call real engine functions but a standard opening has `paddocks: []` and no create/seed path exists (F8). `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:264`) omits `paddockId`, so a native caller cannot target a paddock (N4). Forage budgeting is advisory-only and predator constants are duplicated (F16). Source-verified, runtime not re-probed.

**Fix.** Add a paddock-creation action and `paddockId` schema keys; enforce or relabel the forage budget; share one predator constant set.
