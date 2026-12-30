# Lacewing release — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/beneficial-02-lacewing.md` for the single
`lacewing` beneficial release (`Green lacewings`, efficacy `0.3`, release
`2,200¢/acre`, 35-day persistence, targets `soybean_aphid` and
`corn_rootworm`). Re-derived from current source on 2026-12-28.

## Verdict

**Partially functional** — the source-verified end-to-end loop exists, but
three open barriers/defects remain and no fixed-seed dispatcher probe was
executed.

- **Technical support: supported with gaps.** Every stage has a live caller
  from `TOOL_REGISTRY` through `releaseBeneficials` to `fieldPestQuality`
  settlement, observation and invariants. Open gaps: the consumed input lot
  keeps its full NAV value, a zero-quantity lot blocks the default release
  path, and pest alerts still name only `spray_field`.
- **Economic result: not verified at runtime.** Source arithmetic shows a
  ceiling saving of ≈$48.30/ac on soybean aphid and ≈$75.90/ac on corn
  rootworm against $22/ac, but a break-even baseline loss of ≈9.1% (soybean) /
  ≈7.3% (corn) and a per-acre/per-each lot double-charge drift.

### Probe coordinates (recorded, not executed)

- Seed: `lacewing-audit-2026`
- Ruleset: `realism_v1`
- Opening scenario: `standard`
- Horizon: 365 days / 1,460 ticks (one crop year)

No fixed-seed dispatcher probe was run (operator authorization was not given),
so every runtime claim is marked not re-probed. Committed test artifacts are
dated evidence, not proof that today's runtime behaves identically.

## Evidence classes used

- `source-verified` — read directly from the current `src/` / `lat.md/` tree.
- `committed-artifact` — committed test in the tree (not executed).
- `runtime-probed` / `historical` — not used in this pass.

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
| 1. Identity and profile | Fully functional (source) | `BENEFICIAL_PROFILES.lacewing`; catalogue projection; provisional + source register |
| 2. Release action and cost | Functional, two lot-path defects | `release_beneficials` handler → `releaseBeneficials`; ledger post; cap; duplicate gate |
| 3. Suppression seam | Fully functional (source) | `beneficialSuppression` → `cropRelevantBeneficialSuppression` → `fieldPestSuppression` → `fieldPestQuality` |
| 4. Pest interaction | Functional (source; runtime unprobed) | per-field `fieldPestQuality` → `cumulativeQuality` → harvest yield/grade |
| 5. Expiry and repeatability | Functional; year-boundary clamp is Low | `isActiveBeneficialRelease`, `Math.max(MIN_SUPPRESSION, 1 − efficacy)`, `untilDay` |
| 6. Observation and alerts | Partial; pest alert steers to spray only | `scout_field`, `fieldDecisionProjection`, `beneficialExpiryAlerts` |
| 7. Failure modes | Functional (source); thin refusal payloads | cap/cash/inventory/crop/duplicate gates before ledger |
| 8. Profit, invariants, repeatability | Technical supported; economics unprobed | ledger post, `assertStateInvariants`, winter kill, NAV lot-value leak |

## Findings at a glance

- **LW-01 (High)** — consumed beneficial lot keeps its full `valueCents` in
  inventory NAV; no pro-rating or removal.
- **LW-02 (Medium)** — a zero-quantity matching lot makes a later release
  without `lotId` fail `INSUFFICIENT_INVENTORY`, breaking the cash-only path.
- **LW-03 (Medium)** — threshold pest alerts name only `spray_field`.
- **LW-04…LW-10 (Low)** — per-acre/per-each lot pricing, year-boundary
  truncation, stale lat.md text, re-release without marginal suppression, thin
  refusals, handler suppression readout, history compaction/invariants.

## Method

- No source, test, catalog, configuration or `lat.md/` file was modified.
- `prior/` and `probes/` do not exist for this entity and were left untouched.
- Every stage trace is `source-verified`; the fixed-seed runtime probe was not
  authorised and was not executed.
