# Lady beetle release — FarmBench individual-entity audit

Static audit of `prompts/plan-prompt/beneficial-01-lady-beetle.md` for the
`lady_beetle` beneficial release (Lady beetles, efficacy 0.35, 1,800¢/ac,
30-day persistence, target `soybean_aphid`). Re-derived from source on
2026-12-28; implementation and regression verification completed 2026-12-31.

## Verdict

**Fully functional (source-verified and regression-verified).** All open
findings from the original audit (M-01 and L-01 through L-08) are implemented
and covered by passing targeted regression tests. Runtime fixed-seed economics
were not re-probed (operator authorization was not given); the economic result
remains source-derived, as documented in stage 8.

Technical support: **supported** (all core gates pass on source; the Medium
alert gap and all Low economic/documentation drifts are fixed and verified).

Economic result: **source-derived, not runtime-probed**. Source arithmetic puts
the maximum gross aphid saving at ~$56.35/ac (0.35 × 20% of a 70 bu/ac × $11.50
soybean ceiling) against $18/ac of cost, so break-even needs roughly a 6.4%
baseline aphid loss over the active window. Release windows truncated at the
crop-year boundary are now disclosed (`windowTruncated`/`effectiveDays`), and a
consumed input lot's book value is credited against the per-acre band.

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
| 2. Release action and cost | Functional (pricing drift fixed and verified) | `release_beneficials` handler, `releaseBeneficials`, ledger posting |
| 3. Suppression seam | Fully functional (source) | `beneficialSuppression` → `cropRelevantBeneficialSuppression` → `fieldPestSuppression` → `fieldPestQuality` |
| 4. Pest interaction | Fully functional (source; runtime unprobed) | per-field `fieldPestQuality` in harvest settlement |
| 5. Expiry and repeatability | Functional (truncation disclosed and verified) | `isActiveBeneficialRelease`, `Math.max(MIN_SUPPRESSION, 1 - efficacy)` |
| 6. Observation and alerts | Fixed and verified | pressure alerts now offer `release_beneficials` alongside `spray_field` |
| 7. Failure modes | Functional (source) | cap/cash/inventory/crop/duplicate gates before ledger |
| 8. Profit, invariants, repeatability | Technical verified; economics source-derived | ledger post, `assertStateInvariants`, second-season winter kill |

## Implementation status

Open findings have been implemented and regression-verified; see the
"Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md)
and the post-implementation commands in
[verification.md](verification.md).
