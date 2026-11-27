# README — Apple orchard block (`apple`) entity-readiness audit

**Overall verdict: Partially functional.** The establishment → care → bearing-gate → harvest → sale → NAV/removal loop is present and source-verified, but a caller-triggered invariant crash and a latent later-age score hazard block full functional status. **Separate economic result:** no in-horizon monetization for `apple` (bearing age > 1); the block is an honestly disclosed capital/NAV play.

- Persona: Apple orchard block (`apple`) as a multi-year capital asset, seed `fb-audit-044` recorded, **no runtime probe executed**. Evidence classes: **source-verified** (direct read of current `src/` and `lat.md/`), **committed-artifact** (dated prior report, not proof of current behaviour), **runtime-probed** (a dispatcher/tick execution actually run), **historical** (superseded claim). No runtime probe was run in this audit.
- `PERENNIAL_PROFILES.apple` (`perennial-blocks.ts:37-52`): chillHours 900, dormant 350-70 (wrap), thin 100-160, bearingAgeYears **4**, biennialStrength **0.18**, targetCropLoadPct 65, establishment 1,800,000¢/acre, prune 24,000¢/acre, thin 32,000¢/acre, 20,000 lb/acre at bearing, 45¢/lb.
- age = yearIndex - establishedYearIndex + 1; `harvestBlock` returns `NOT_BEARING` while age < 4 (`:476-477`). Single 365-day run cannot bear → `get_perennial_profiles` sets `noMonetizationPath: true` and `yearsToBearing: 4` (`tools/registry/perennial-blocks.ts:462-463`).

## Stage documents
- [Stage 1: Identity, catalog exclusion and discovery](stage-01-identity-catalog-discovery.md)
- [Stage 2: Establishment and block creation](stage-02-establishment-block-creation.md)
- [Stage 3: Training system and crop load](stage-03-training-system-crop-load.md)
- [Stage 4: Dormant pruning and annual work](stage-04-dormant-pruning-annual-work.md)
- [Stage 5: Multi-year maturation and the bearing gate](stage-05-multi-year-maturation-bearing-gate.md)
- [Stage 6: Yield factor mechanics](stage-06-yield-factor-mechanics.md)
- [Stage 7: Harvest and grade](stage-07-harvest-and-grade.md)
- [Stage 8: Sale and outlet gates](stage-08-sale-and-outlet-gates.md)
- [Stage 9: NAV, value and removal](stage-09-nav-value-and-removal.md)
- [Stage 10: Alerts and observation](stage-10-alerts-and-observation.md)
- [Stage 11: Failure modes and recovery](stage-11-failure-modes-and-recovery.md)
- [Stage 12: Profit, invariants and repeatability](stage-12-profit-invariants-repeatability.md)

## Cross-cutting
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and positive/negative regressions.
- [verification.md](verification.md) — sources read, probes not run, prior-artifact reconciliation.

## Top findings (severity)
1. **Critical** — P-01: `record_block_yield` persists unbounded score → next tick throws (`registry/perennial-blocks.ts:383-399` vs `invariants-extra.ts:459`).
2. **High** — P-02: harvested factor can exceed the 1.0 invariant bound in later years (`perennial-blocks.ts:713-745`, `:513`).
3. **Medium** — P-03: schema admits `crop_id` but handler ignores it (`registry/perennial-blocks.ts:135` vs `:183`).
4. **Medium** — P-04: owner-hour gate no-op without the `wellbeing` seam (`:42-64`).
