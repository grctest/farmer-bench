# Prompt: lime (FarmBench individual-entity audit)

Individual-entity readiness audit for the `lime` input, re-derived from the
current tree on 2026-12-29 against `prompts/plan-prompt/input-03-lime.md`.

## Verdict

**Functional — all 11 audit findings implemented and verified** (2026-01-01).
The original 2026-12-29 source-only verdict ("partially functional") is
superseded by the fixes recorded in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-01-01).

- Technical support: the full loop is wired and now correct at every seam —
  catalog identity, purchase (`order_input`, `product_id` alias accepted),
  booking (`apply_lime`), settlement (pH response never acidifies, surface pass
  + tillage reaches the neutral target), observation (surface-default expected
  pH with the incorporated step disclosed, spreader prerequisite disclosed),
  and refusal semantics (no reserving residue, enabling tools named).
- Economics: the recommendation is capped at the 2 t/ac pH saturation rate and
  over-application warns that the extra tonnage buys nothing, so the advisory no
  longer over-buys 2.4–6.2× the rate the response curve needs.
- Runtime evidence: `tests/unit/entity-readiness/inputs-lime.test.ts` exercises
  L-01..L-11 end to end (20 test cases, all passing), alongside the existing
  lime suites. A 365-day fixed-seed sweep was not run (out of scope for this
  pass); no finding is blocked.

## Verdict (audit pass, 2026-12-29) — superseded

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

> Audit-pass (2026-12-29) evidence, kept verbatim. Current post-fix status for
> every row is in
> [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-01-01).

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
