# Lady beetle release — FarmBench individual-entity audit

Static audit of `prompts/plan-prompt/beneficial-01-lady-beetle.md` for the
`lady_beetle` beneficial release (Lady beetles, efficacy 0.35, 1,800¢/ac,
30-day persistence, target `soybean_aphid`). Re-derived from current source on
2026-12-28.

## Verdict

**Partially functional** — source-verified end-to-end loop; runtime not re-probed.

Technical support: **supported with gaps** (all core gates pass on source; one
Medium observation gap and several Low economic/documentation drifts).

Economic result: **not verified at runtime**. Source arithmetic puts the
maximum gross aphid saving at ~$56.35/ac (0.35 × 20% of a 70 bu/ac × $11.50
soybean ceiling) against $18/ac of cost, so break-even needs roughly a 6.4%
baseline aphid loss over the active window; the tool charges the full per-acre
band even when the season-end window is truncated.

### Probe coordinates (recorded, not executed)

- Seed: `lady-beetle-audit-2026`
- Ruleset: `realism_v1`
- Opening scenario: `standard`
- Horizon: 365 days / 1,460 ticks (one crop year)

No fixed-seed dispatcher probe was run (operator authorization was not given),
so every runtime claim below is marked not re-probed. Committed test artifacts
are dated evidence, not proof of today's runtime.

## Evidence classes used

- `source-verified` — read directly from the current `src/` / `lat.md/` tree.
- `committed-artifact` — committed reference snapshot or test in the tree.
- `historical` / `runtime-probed` — not used in this pass.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-01-identity-profile.md](stage-01-identity-profile.md)
- [stage-02-release-action-cost.md](stage-02-release-action-cost.md)
- [stage-03-suppression-seam.md](stage-03-suppression-seam.md)
- [stage-04-pest-interaction.md](stage-04-pest-interaction.md)
- [stage-05-expiry-repeatability.md](stage-05-expiry-repeatability.md)
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md)
- [stage-07-failure-modes.md](stage-07-failure-modes.md)
- [stage-08-profit-invariants.md](stage-08-profit-invariants.md)

## Summary table

| Stage | Verdict | Key evidence |
|---|---|---|
| 1. Identity and profile | Fully functional (source) | `BENEFICIAL_PROFILES.lady_beetle`, catalogue projection, provisional register |
| 2. Release action and cost | Functional, two Low pricing drifts | `release_beneficials` handler, `releaseBeneficials`, ledger posting |
| 3. Suppression seam | Fully functional (source) | `beneficialSuppression` → `cropRelevantBeneficialSuppression` → `fieldPestSuppression` → `fieldPestQuality` |
| 4. Pest interaction | Fully functional (source; runtime unprobed) | per-field `fieldPestQuality` in harvest settlement |
| 5. Expiry and repeatability | Functional, year-boundary truncation is Low | `isActiveBeneficialRelease`, `Math.max(MIN_SUPPRESSION, 1 - efficacy)` |
| 6. Observation and alerts | Partial — no release enabling tool on pest alerts | scouting + field observation; expiry alerts only |
| 7. Failure modes | Functional (source) | cap/cash/inventory/crop/duplicate gates before ledger |
| 8. Profit, invariants, repeatability | Partially verified (economics not probed) | ledger post, `assertStateInvariants`, second-season winter kill |
