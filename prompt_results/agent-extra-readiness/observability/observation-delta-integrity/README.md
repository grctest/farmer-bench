# Observation delta integrity - agent-readiness audit

Lens: `observationDelta` reports only real notice/work-order/cash changes that
reconcile to `buildObservation`.
Persona: an AI agent on a fixed-seed (`--seed 1`) season captures
`get_observation` before and after a cash-and-notice-producing action and feeds
both to `observationDelta` offline, reconciling every count and currency delta
against the `changes` sets.

**Verdict: READY-WITH-GAPS.** The delta is a live dispatcher path and is exact
per record (added/changed/removed by id), and a new day returns the full view.
But `noticeCountDelta` comes from the uncapped total while `changes.notices`
comes from the 100-cap slice, and `financeDelta` omits NAV when one side has no
NAV, so a suppressed change and an unchanged value look identical.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | Delta mode is dispatcher-only, not in the schema. |
| 2 | Baseline view | [02-baseline-view.md](02-baseline-view.md) | Counts, cash, debt, NAV present. |
| 3 | State mutation | [03-state-mutation.md](03-state-mutation.md) | One action can change notice, order and cash. |
| 4 | After view | [04-after-view.md](04-after-view.md) | Same day/phase selects delta. |
| 5 | Count reconciliation | [05-count-reconciliation.md](05-count-reconciliation.md) | Notices can disagree; work orders reconcile. |
| 6 | Currency reconciliation | [06-currency-reconciliation.md](06-currency-reconciliation.md) | Finance delta exact when both sides have a value. |
| 7 | No-change case | [07-no-change-case.md](07-no-change-case.md) | No deltas; new day returns full. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | No committed delta probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
