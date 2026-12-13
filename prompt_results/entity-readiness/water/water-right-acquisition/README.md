# water_right_acquisition audit index

- **Entity:** the water-right acquisition path (`WR-<fieldId>` / `WELL-<fieldId>`) - dated state, not a catalog source.
- **Prompt:** `prompts/plan-prompt/water-03-water-right-acquisition.md`
- **Target:** `prompt_results/entity-readiness/water/water-right-acquisition/` (this folder, replacing the earlier run)
- **Evidence base:** current `src/farmbench` tree, `lat.md/*.md` as intent only. No runtime probe, no `bun test`, no check chain, no provider. Runtime **not re-probed**.
- **Overall verdict:** **Partially functional** (technical) / **Not verifiable** (economic)
- **Technical support:** the right is created with a handler-derived price, capped term, full-field acres and expiry; feasibility returns every named rejection non-destructively; settlement clamps and discloses; the burst gate is shared. Gaps: expiry/acres are unobservable, re-purchase resets annual usage, the surface drought cutoff does not reach delivery, and an implicit free well bypasses acquisition.
- **Economic result:** Not established; no fixed-seed run, and energy at published rates is negligible.
- **Seed / ruleset / scenario / horizon:** none executed (see `verification.md`).

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity and acquisition | Partially functional | dated right; expiry hidden (WRA-01) |
| 2 | Right acquisition and cost | Partially functional | priced/capped; re-purchase resets usage (WRA-02) |
| 3 | Feasibility gates | Functional | all codes specific, non-destructive |
| 4 | Source selection under drought | Partially functional | deterministic; cutoff not at delivery (WRA-03) |
| 5 | Volume, energy and stage weights | Partially functional | same mismatch (WRA-03) |
| 6 | Yield effect and uniformity | Functional | live soil water stress; uniformity applied |
| 7 | Frost, winterisation and burst pipe | Functional | dated, gated, repairable |
| 8 | Setbacks and environmental gates | Functional | order warning; 0.7 efficacy at settlement; doc drift (WRA-05) |
| 9 | Drainage interaction | Functional | same field water state |
| 10 | Observation and alerts | Functional | limit, cut, deadline, enabling tools |
| 11 | Ledger, NAV and settlement | Functional | integer litres/cents; denial posts nothing |
| 12 | Profit, invariants and repeatability | Not verifiable | no runtime |

## Findings summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 2 |

1. **WRA-01 (Medium)** - Expiry year and acres never appear in status, purchase response or alerts. `src/farmbench/tools/registry/water.ts` (224-230, 477-511); `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView` (2118-2188).
2. **WRA-02 (Medium)** - Re-purchase replaces the active right/well and resets `usedMl`, replenishing the annual limit and switching source silently. `src/farmbench/engine/water-rights.ts#acquireWaterRight` (240-276).
3. **WRA-03 (Medium)** - The surface drought cutoff is a selection/purchase gate only; delivery uses the 25% well cut. `water-rights.ts#wellCapacityMm` (286-301); `catalog/water.ts#waterSourceDroughtAvailability` (70-90).
4. **WRA-04 (Low)** - A free implicit 25 ML / 3,000 LPM well bypasses acquisition on feature parcels. `water-rights.ts#ensureFieldWater` (180-216), `#defaultWell` (157-166).
5. **WRA-05 (Low)** - Doc drift: `fieldWaterBudgetView`/`frostGuardActiveOn` are live; `waterStressFactor` is advisory. `tools/registry/observability.ts` (637), `water-operations.ts` (456).

See `findings-and-fixes.md` and `verification.md`.
