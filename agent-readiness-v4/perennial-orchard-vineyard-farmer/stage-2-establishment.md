# Stage 2 — Establishment

**Current state: mechanically works; economically blocked (S-02).**

`establish_perennial_block` charges the profile cost, converts the field into a NAV-bearing perennial structure, and keeps orchard ids out of the annual crop catalog (`src/farmbench/engine/perennial-blocks.ts:139-208`; `src/farmbench/catalog/schemas.ts`). `plant_field` refuses a block field with `BLOCK_FIELD_OCCUPIED` + `enablingTool: 'remove_perennial_block'`, so annual-crop separation holds.

**Blockers.** All four profiles cost 1.5–2.2m¢/acre against ~10m¢ opening cash (`:28,44,60,76`), so every profile is `INSUFFICIENT_FUNDS` at day 1 without credit; `request_credit` approval is still disconnected from repayment capacity. Note the v3 benchmark profitability finding is only PARTIAL (2/3 profitable; seed 1 unprofitable at −478,835¢, seeds 2–3 profitable), and that is the whole-farm scripted driver, not an orchard season. **V3-01:** training-system cost/yield factors are published but not applied by `establishBlock`, so the chosen system has no cost effect. Source-verified, runtime not re-probed.
