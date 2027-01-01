# Parasitic wasp release — FarmBench individual-entity audit

Static audit of `prompts/plan-prompt/beneficial-03-parasitic-wasp.md` for the
`parasitic_wasp` beneficial release (Parasitic wasps, efficacy 0.4, 2,600 ¢/ac,
25-day persistence, target `corn_rootworm`). Re-derived from current source on
2026-12-28.

## Verdict

**Fully functional after remediation (2026-12-31)** — every finding PW-01..PW-10
is implemented and regression-verified; a fixed-seed dispatcher probe was run
(see [verification.md](verification.md) and the Implementation status section of
[findings-and-fixes.md](findings-and-fixes.md)).

- Technical support: **supported and enforced**. Every named seam resolves:
  profile → exposed tool → handler → ledger/inventory → per-field release record
  → `fieldPestSuppression` → `fieldPestQuality` → nightly `cropQuality` →
  harvest yield → scouting/observation → invariants. Stage-blind eligibility,
  alert steering, duplicate-active charging, window clamping and refusal
  payloads are all fixed.
- Economic result: **explicitly disclosed as non-viable on yield alone**. The
  2,600 ¢/ac band remains the published identity band; instead of a hidden
  loss, `beneficialEconomicsAdvisory` now publishes the source-derived
  break-even pressure (> 1, i.e. unreachable at the corn yield ceiling) on the
  release result, field eligibility and active-release view (PW-03).

The original audit snapshot below (recorded 2026-12-28, pre-remediation) is
preserved as evidence.

- Technical support: **supported in source with gaps**. Every named seam
  resolves: profile → exposed tool → handler → ledger/inventory → per-field
  release record → `fieldPestSuppression` → `fieldPestQuality` → nightly
  `cropQuality` → harvest yield → scouting/observation → invariants. No runtime
  success is claimed.
- Economic result: **not viable in source-derived arithmetic**. At 2,600 ¢/ac
  against a 220 bu/ac × 460 ¢/bu corn ceiling, a single 25-day release raises
  the harvest yield channel by at most ~0.33% (~330 ¢/ac), so the release is
  roughly 8× its maximum modelled yield benefit in a single season.

### Probe coordinates (recorded, not executed)

- Seed: `parasitic-wasp-audit-2026`
- Ruleset: `realism_v1`
- Opening scenario: `standard`
- Horizon: 365 days / 1,460 ticks (one crop year)

No fixed-seed public-dispatcher probe was run (operator authorization was not
given). Every runtime claim is therefore marked not re-probed; committed tests
are dated artifacts, not proof of today's runtime.

## Evidence classes used

- `source-verified` — read directly from the current `src/` and `lat.md/` tree.
- `committed-artifact` — committed test or catalog row in the tree.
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
| 1. Identity and profile | Fully functional (source) | `BENEFICIAL_PROFILES.parasitic_wasp`, `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6`, `MIN_SUPPRESSION = 0.4`, `bee_supply.json` row |
| 2. Release action and cost | Functional (source), two Low pricing drifts | `release_beneficials` handler, `releaseBeneficials`, ledger + lot decrement |
| 3. Suppression seam | Fully functional (source) | `beneficialSuppression` → `cropRelevantBeneficialSuppression` → `fieldPestSuppression` → `fieldPestQuality` |
| 4. Pest interaction | Functional in source; attenuated and stage-gated | per-field `fieldPestSuppression` in harvest settlement; corn pest weight 0.15 |
| 5. Expiry and repeatability | Functional (source), year-boundary clamp Low | `isActiveBeneficialRelease`, `Math.max(MIN_SUPPRESSION, 1 - efficacy)` |
| 6. Observation and alerts | Partial — expiry alert exists, threshold alert omits the release tool | `activeBeneficialReleaseView`, `beneficialExpiryAlerts`, `pestObservationAlerts` |
| 7. Failure modes | Functional (source); field duplicate guard untested | cap/cash/inventory/crop/duplicate gates before ledger |
| 8. Profit, invariants, repeatability | Partially verified; economics negative | harness contract, `assertStateInvariants`, second-season winter kill |

## Method

- All ten `lat.md/` sections named by the prompt, root `README.md` and
  `CHANGELOG.md` were read before source tracing.
- Source was traced from `TOOL_REGISTRY` → `providerVisibleTools` →
  `availableToolsForState` → `validateToolArgs` → `invokeTool` → handler →
  engine mutation → tick/observation → settlement → invariants.
- No `bun test`, full check chain, live model provider, or dispatcher probe was
  run. No source, test, catalog, config or `lat.md/` file was modified.
