# Parasitic wasp (`parasitic_wasp`) - entity readiness audit

- Prompt: `prompts/plan-prompt/beneficial-03-parasitic-wasp.md`
- Output: `prompt_results/entity-readiness/beneficials/parasitic-wasp/`
- Evidence basis: source-first. No test suite, check chain or live model provider was run. The optional fixed-seed dispatcher probe was **not** authorized, so nothing in this pack is **runtime-probed**.
- Scenario reasoned about (recorded, not run): seed `wasp-audit-2026`; standard catalog ruleset (`configId: 'standard'`, default run config); opening `buildStartingState(catalog)` = one 40-acre leased field `F-001` with two opening zones, no crop stand and 10,000,000¢ cash; planned play = plant corn in the April 15-June 5 window, release `parasitic_wasp` during the emergence/vegetative rootworm-susceptible stage, harvest at maturity and sell; horizon 365 days / 1,460 ticks on the March-to-February crop-year calendar.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** the release is exposed once, reachable in M/A/E, priced per acre, posted to the ledger, persisted on the field, projected into scouting/observation, expiry-alerted, invariant-checked and consumed by the live pest-quality settlement path. It is not "fully functional" because settlement applies the wasp factor to aggregate pest loss (including non-target pests and the weed-seedbank penalty), the input-lot path degrades after one use, and the agent-facing suppression read does not equal the settlement factor.
- **Economic result:** **not viable** under source-derived arithmetic. The corn pest-quality weight, the 25-day window, the susceptible-stage limit and the 0.4 efficacy bound the recoverable yield value of one 2,600¢/acre release at a few dollars per acre; even the most extreme full-season reading does not cover six releases.

## Stage index

| # | Document | Stage verdict |
|---|---|---|
| 1 | `stage-01-identity-profile.md` | pass |
| 2 | `stage-02-release-action-cost.md` | partial |
| 3 | `stage-03-suppression-seam.md` | pass (live seam) / partial (attribution) |
| 4 | `stage-04-pest-interaction.md` | effective, not re-probed |
| 5 | `stage-05-expiry-repeatability.md` | partial |
| 6 | `stage-06-observation-alerts.md` | partial |
| 7 | `stage-07-failure-modes.md` | partial |
| 8 | `stage-08-profit-invariants.md` | technical pass / economic fail |

- `findings-and-fixes.md` - all findings ranked, each with an exact fix and paired regression scenarios.
- `verification.md` - what was checked, what was not, evidence counts and prior-artifact mapping.

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 6 |
| Low | 5 |
| **Total** | **13** |

The two High findings (WSP-01 aggregate pest-quality credit, WSP-02 exhausted beneficial lot)
are the ones that most change what the release actually does; WSP-07 records the
economic result separately.
