# Custom baling contractor (`baling`) - FarmBench individual-entity audit

Prompt: `prompts/plan-prompt/contractors-05-custom-baling.md` (executed as written).

**Fixed parameters for every claim in this report**

| Parameter | Value |
|---|---|
| Seed | `farmbench-audit-baling-01` |
| Ruleset | `realism_v1` (the only ruleset; `resolveRunConfig` always resolves it) |
| Opening scenario | `standard` (canonical opening, `CANONICAL_OPENING_ID`, built by `buildStartingState`; field `F-001` is 40 acres on the starting lease) |
| Horizon | 365 days / 1,460 ticks (one crop year) |
| Runtime probe | **None authorized.** No dispatcher probe, no test run, no live model provider. Runtime behaviour is marked *not re-probed*. |

Evidence classes used: **source-verified** (read from current source), **committed-artifact** (checked-in tests/docs/artifacts), **runtime-probed** (none in this audit), **historical** (earlier reports).

## Overall verdict

**Partially functional.**

## Technical result (separate)

**Partially functional.** The service identity, constants, registration, phase gate, booking, quote curve, cancellation, standing and ledger settlement are all present and source-verified, and the recorded-only claim is honest: a paid baling hire mints no hay, no feed inventory and no field effect. But the hired crew-days are never consumed by the scheduler, by `manage_forage`, or by any `bale_straw` path, so the hire cannot substitute for an unavailable owned baler/operator; capacity is re-derived by several inconsistent readouts; and two legal state sequences can trip the Night invariant gate.

## Economic result (separate)

**Not viable as a production service.** Every baling hire is a pure cost (1,400-3,500 cents/acre; 56,000 cents for 40 acres at the week-0 quote on the fixed seed) with no feed, field effect or transferable crew capacity; the only side effect is +2 contractor standing, which is bounded to a 0.8-1.2 allocation factor and cannot repay the hire for any plausible future contractor spend. Neither the 1,400-cent reference rate nor one seed establishes profitability - the argument holds for any seed because the hire produces nothing.

## Findings

17 findings: **1 Critical, 3 High, 6 Medium, 7 Low**. See [findings-and-fixes.md](findings-and-fixes.md).

| Severity | Ids |
|---|---|
| Critical | BAL-01 |
| High | BAL-02, BAL-03, BAL-06 |
| Medium | BAL-04, BAL-05, BAL-07, BAL-08, BAL-09, BAL-10 |
| Low | BAL-11, BAL-12, BAL-13, BAL-14, BAL-15, BAL-16, BAL-17 |

## Documents

| Stage | Document | Result |
|---|---|---|
| 1 Identity, service ID and discovery | [stage-01-identity-and-discovery.md](stage-01-identity-and-discovery.md) | Pass with gaps (BAL-07, BAL-12, BAL-14, BAL-15) |
| 2 What it does versus what it records | [stage-02-recorded-only.md](stage-02-recorded-only.md) | Pass on recorded-only honesty; gaps BAL-08, BAL-09 |
| 3 Best/worst time: seasonal capacity windows | [stage-03-seasonal-capacity.md](stage-03-seasonal-capacity.md) | Partial (BAL-05, BAL-08, BAL-15) |
| 4 Booking, lead time and capacity | [stage-04-booking-capacity.md](stage-04-booking-capacity.md) | Partial (BAL-03, BAL-04, BAL-05) |
| 5 Pricing, rate curves and reputation | [stage-05-pricing-reputation.md](stage-05-pricing-reputation.md) | Partial (BAL-10) |
| 6 Quality of service and enabling gates | [stage-06-quality-gates.md](stage-06-quality-gates.md) | Pass with gap (BAL-08) |
| 7 Cancellation, penalties and failure modes | [stage-07-cancellation-failures.md](stage-07-cancellation-failures.md) | Partial (BAL-06, BAL-17) |
| 8 Interaction with fields, herds, machines, staff | [stage-08-fields-herds-machines-staff.md](stage-08-fields-herds-machines-staff.md) | Fail on crew substitution (BAL-02) |
| 9 Settlement and ledger/NAV | [stage-09-settlement-ledger-nav.md](stage-09-settlement-ledger-nav.md) | Pass (caveat BAL-06) |
| 10 Standing and reputation consequences | [stage-10-standing-reputation.md](stage-10-standing-reputation.md) | Pass |
| 11 Observation and the next enabling tool | [stage-11-observation-next-tool.md](stage-11-observation-next-tool.md) | Partial (BAL-11, BAL-08) |
| 12 Profit, invariants and repeatability | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) | Technical partial; economic not viable; runtime not verifiable |

Method and evidence log: [verification.md](verification.md).
