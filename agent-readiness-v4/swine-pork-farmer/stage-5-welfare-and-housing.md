# Stage 5 — Welfare and housing (v4)

**Works.** Welfare bands, free-range vs confinement, space/heat stress, parasite load and dead-stock disposal are present. **Fixed since v3:** `HOUSING_GUIDE_MATRIX` (`src/farmbench/engine/housing.ts:139`) is now imported by `herdWelfare` (`src/farmbench/engine/livestock-welfare.ts:13,106`), so the published housing guide reaches welfare scoring — the main half of SP-9.

**Still-open.** `herdDiscipline` still early-returns for unmanaged herds (`src/farmbench/engine/livestock-husbandry.ts:49,179`), leaving space/heat/parasite terms unmodeled until a feed lot is recorded (SP-9 residual). Source-verified, runtime not re-probed.

**Fix.** Default bunk/trough/creep values for all herds; drop or soften the `herdUnderManagement` gate.
