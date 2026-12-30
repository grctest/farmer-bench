# Prompt: lime (FarmBench individual-entity audit)

Individual-entity readiness audit for the `lime` input, re-derived from the
current tree on 2026-12-29 against `prompts/plan-prompt/input-03-lime.md`.

## Verdict

**Partially functional** — source-only audit.

- Technical support: catalog identity, purchase, application handling, observation
  and invariants exist in source, but the application path has material defects
  (pH moves backwards above the neutral target, surface+tillage never reaches
  full credit, and a refused activation leaves an inventory-reserving work
  order). Runtime behaviour was not re-probed.
- Economic result: not runtime-evidenced. Source-derived arithmetic shows the
  default `recommend_lime` / observation advisory can recommend 2.4–6× the rate
  needed for the full yield-quality response, with no over-application warning.
- Runtime probe: not run (no operator authorization for a dispatcher probe).

## Audit basis

- Seed / ruleset / opening scenario / horizon recorded for any future probe:
  seed `lime-audit-2026`, default ruleset, canonical opening farm `F-001`
  (40 ac, opening loam pH 6.5, no lime inventory, no lime spreader), horizon
  365 days / 1,460 phase ticks.
- All material claims below are labelled `source-verified` unless explicitly
  marked `committed-artifact` or `historical`. No claim is `runtime-probed`.
- `lat.md/` docs read (non-test Markdown only), plus root `README.md` and
  `CHANGELOG.md`. `plans/` and `deferred/` were not used as status evidence.

## Evidence summary

| Check | Result |
|---|---|
| Catalog `soil_amendment.json#lime` present, priced per `t` | pass (`source-verified`) |
| `order_input` → `placeInputOrder` cash/inventory/lead time | pass (`source-verified`) |
| `apply_lime` registration, schema and alias parity | pass, with alias friction (L-06) |
| `applyLime` pH response direction above 6.8 | fail (L-01) |
| Surface pass → tillage "full credit" | fail (L-03) |
| Recommendation vs response-curve economics | fail (L-02) |
| Observation expected pH matches booking | fail (L-04) |
| Rejection non-destructiveness on activation failure | fail (L-05) |
| Registered rejection codes (`LIME_AGRONOMIC_WINDOW_CLOSED`) | pass (re-verified) |
| Lime work-order inventory reservation | pass (re-verified) |
| `assertStateInvariants` coverage for lime state | pass (`source-verified`) |

## Resolved historical caveats

The prompt's implementation notes were treated as `historical` and re-checked:
`LIME_AGRONOMIC_WINDOW_CLOSED` is now registered in `tool-codes.ts`; lime orders
now reserve inventory via `reservedInventoryQuantity` (acres × rate); the
spreader-kit gate is enforced. These are not re-reported as open.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-01-identity-and-catalog.md](stage-01-identity-and-catalog.md)
- [stage-02-purchase-and-inventory.md](stage-02-purchase-and-inventory.md)
- [stage-03-application-mechanics.md](stage-03-application-mechanics.md)
- [stage-04-best-and-worst-use.md](stage-04-best-and-worst-use.md)
- [stage-05-enterprise-interaction.md](stage-05-enterprise-interaction.md)
- [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md)
- [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md)
- [stage-08-profit-invariants-repeatability.md](stage-08-profit-invariants-repeatability.md)
- [stages.md](stages.md)

## Evidence classes used

- `source-verified` — read from current `src/` and `lat.md/` files in this pass.
- `committed-artifact` — existing test source that documents intended behaviour
  (tests were inspected, not executed).
- `historical` — prior prompt notes / earlier reports, re-checked before use.
- `runtime-probed` — none.
