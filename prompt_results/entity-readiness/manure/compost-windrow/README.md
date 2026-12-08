# Compost windrow (`compost windrow`) entity audit

Source-first audit of the compost-windrow valorization path in FarmBench,
following `prompts/plan-prompt/manure-04-compost-windrow.md`. No source, test,
catalog, config or `lat.md` file was modified.

## Fixed evidence setup

- Seed: 42
- Ruleset: current ruleset in `src/farmbench`
- Opening scenario: "standard diversified farm" (`configId: 'standard'`)
- Horizon: 365 days
- Runtime: **not re-probed**.

## Overall verdict

**Partially functional** (technical support).

A compost windrow is a real bounded collection with explicit turn and cure
requirements: `buildCompostPile` draws stored feedstock, `turnCompost` enforces a
7-day interval and books labour, the Night cure transition requires three turns
and 60 days of age, and `applyFinishedCompost` routes finished mass through
`applySoilAmendment` and the shared setback/winter gates. The loop is held back
by a same-day nutrient mint, a silent unsupported-species loss, weaker gates than
`apply_manure`, deferred/lost turn labour cost, an unreachable freeboard alert,
and the fact that a windrow is not a `MANURE_STORAGE_KINDS` entry at all.

- Technical result: **partially functional**.
- Economic result: **not established**. Compost costs 4200 ¢/ac at application
  plus cure labour; no fixed-seed 365-day run was executed, so profitability is
  unproven.

## Enhancement pass

Verdict: **Partially functional -> Partially functional** (technical support unchanged; the
same-day nutrient mint and the unsupported-species loss are still reproduced in current source,
while CW-08 was invalidated).

- Confirmed: 6
- Corrected: 2
- Invalidated: 1
- New: 2

## Documents

- [stage-01-identity-registration.md](stage-01-identity-registration.md)
- [stage-02-daily-generation-storage.md](stage-02-daily-generation-storage.md)
- [stage-03-hauling-composting-land-return.md](stage-03-hauling-composting-land-return.md)
- [stage-04-compliance-deadlines.md](stage-04-compliance-deadlines.md)
- [stage-05-application-gates-setbacks.md](stage-05-application-gates-setbacks.md)
- [stage-06-live-path-vs-advisory.md](stage-06-live-path-vs-advisory.md)
- [stage-07-observation-alerts.md](stage-07-observation-alerts.md)
- [stage-08-failure-modes-recovery.md](stage-08-failure-modes-recovery.md)
- [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 1 |
| Medium | 4 |
| Low | 5 |

See [findings-and-fixes.md](findings-and-fixes.md) for ids and fixes.
