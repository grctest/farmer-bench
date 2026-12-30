# Operating line of credit — FarmBench individual-entity audit

Static audit of the `operating line` (revolving short-term credit line) for prompt
`prompts/plan-prompt/finance-01-operating-line.md`. Re-derived from current source on
2026-12-29; the prior stub report in this folder was replaced.

## Overall verdict

**Partially functional** — source-verified mechanics exist end to end (opening facility,
draw, Night accrual, rollover/covenant deadlines, lien gates, ledger/NAV persistence),
but two High defects break the advertised behaviour: the calibrated band clamps the charged
rate to a constant, and the draw tool does not enforce the published eligibility gates.

- **Technical support: partially functional.** Exposed, reachable and executed from source,
  but no fixed-seed dispatcher probe was run in this pass (no operator authorization), so
  runtime success is **not** claimed.
- **Economic result: not re-probed.** Source-derived arithmetic proves the operating-line
  rate is always 875 bps across ratings/standing (`OL-11`), so the published rating and
  reputation pricing cannot affect charged interest.

## Persona / evidence parameters

| Field | Value |
|---|---|
| Seed | `1` (fixed, for any future probe) |
| Ruleset | `realism_v1` — the only ruleset `resolveRunConfig` resolves |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`): cash 10,000,000¢, debt 0¢, operating line 5,000,000¢ |
| Horizon | 365 days / 1,460 ticks, then a second year for persistence |
| Evidence classes used | `source-verified` only; no `runtime-probed`, no new `committed-artifact` claims |

No `bun test`, full check chain, or live model provider was run. `prior/` and `probes/`
did not exist in this folder and were left absent.

## Section-3 stage results

| # | Stage | Result |
|---|---|---|
| 1 | [Identity and terms](stage-1-identity-and-terms.md) | Partially functional — terms state-derived, rate clamp `OL-11` |
| 2 | [Opening and eligibility](stage-2-opening-and-eligibility.md) | Partially functional — facility is opening state, no rating gate `OL-12` |
| 3 | [Pricing and settlement math](stage-3-pricing-and-settlement-math.md) | Partially functional — integer-cent ledger math present, rate constant `OL-11` |
| 4 | [Nightly life and deadlines](stage-4-nightly-life-and-deadlines.md) | Functional from source — accrual, day-275 rollover, day-306 covenant |
| 5 | [Cross-instrument gates](stage-5-cross-instrument-gates.md) | Functional from source — lien, covenant, insurance-maintained gates |
| 6 | [Reputation and standing](stage-6-reputation-and-standing.md) | Partially functional — default remembered, term pricing dead on the line (`OL-11`) |
| 7 | [Observation and alerts](stage-7-observation-and-alerts.md) | Partially functional — status/deadlines present; lender block conditional (`OL-13`, `OL-16`) |
| 8 | [Failure modes and recovery](stage-8-failure-modes-and-recovery.md) | Partially functional — specific codes except repayment shortfall (`OL-14`, `OL-15`) |
| 9 | [Profit, invariants and repeatability](stage-9-profit-invariants-repeatability.md) | Technical support verified; economics not re-probed |

## Findings

Full detail, fixes and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).

- `OL-11` **High** — `operatingLineRateBps` is clamped to a constant 875 bps by the
  7.75–8.75% band; rating, step-up, package and reputation pricing are inert.
- `OL-12` **High** — `borrow_operating_line` never consults `creditProductAvailable`, so a
  D-rated farm can still draw on the line.
- `OL-13` **Medium** — `get_credit_status` evaluates `equipment_term`/`government_direct`,
  not the operating line, and points `enablingTool` at `request_credit`.
- `OL-14` **Medium** — Caller economics keys (`rate`, `rating`, `primePct`, filing flags)
  are schema-accepted and silently ignored (no `ignoredArgs`).
- `OL-15` **Medium** — `repay_operating_line` refuses empty repayment with generic
  `INVALID_AMOUNT`, no shortfall or enabling tool.
- `OL-16` **Low** — `buildObservation.lender` is absent unless pledged/breach/default,
  omitting due-day fields for an ordinary borrower (headroom is in `cashFlow`).
- `OL-17` **Low** — refused `consent:true` still disburses and records the
  `new_debt_without_consent` marker without saying so in the result.
- `OL-18` **Low** — `persistedLineLimit + collateralHeadroom` double-counts pledged
  collateral already inside the filed borrowing base.
- `OL-19` **Low** — Three different rate numbers can appear for the line
  (`get_credit_status.rateBps`, `lineRateBps`, `get_lender_status` what-if rate).

## Method

- Read all non-test `lat.md/` docs (excluding `tests/` and `.cache/`) plus `README.md` and
  `CHANGELOG.md`; focus docs `finance`, `finance-night`, `information-programs`,
  `events-markets`, `enterprise-economics`, `marketing-channels`, `scoring`, `invariants`,
  `tool-catalog`, `tool-domains`.
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → dispatcher →
  handler → engine mutation → Night composer → observation → ledger/NAV → invariants.
- Recorded the seed, ruleset, opening scenario and horizon above for every source-derived
  statement. No committed artifact was used as evidence of today's behaviour.
- Source symbol and path verification is recorded in [verification.md](verification.md).

## Files

- [README.md](README.md) — this index
- [verification.md](verification.md) — anchor, file and reference verification
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regression scenarios
- [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md)
- [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md)
- [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md)
- [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md)
- [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md)
- [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md)
- [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md)
- [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md)
- [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md)
