# Operating line of credit — FarmBench individual-entity audit

Static audit of the `operating line` (revolving short-term credit line) for prompt
`prompts/plan-prompt/finance-01-operating-line.md`. Re-derived from current source on
2026-12-29; the prior stub report in this folder was replaced.

## Overall verdict

**Implemented and verified** — every finding in the 2026-12-29 audit (`OL-11` … `OL-19`)
is fixed in source and covered by executable regression tests that pass
(`tests/unit/entity-readiness/finance-operating-line.test.ts`, 17 tests). The original
audit evidence below is kept as the historical record; the post-fix status per finding is
in the "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md).

- **Technical support: verified.** A D-rated farm can no longer draw (`OL-12`), the
  charged rate now moves with rating/package/standing (`OL-11`), the status read targets
  the operating line (`OL-13`), and the refusal paths are specific and actionable
  (`OL-14`, `OL-15`).
- **Economic result: rate band verified.** The charged rate is no longer pinned to the
  band ceiling: rating A pays 831 bps, B 850 bps, C 875 bps on the standard opening, and a
  covenant step-up moves the rate above the band up to the published crisis max.
- **Residual caveat:** no fixed-seed 365-day run was re-probed, so `OL-05` (no
  entity-specific seed-1 interest evidence) remains an evidence note, not a code defect.

## Persona / evidence parameters

| Field | Value |
|---|---|
| Seed | `1` (fixed, for any future probe) |
| Ruleset | `realism_v1` — the only ruleset `resolveRunConfig` resolves |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`): cash 10,000,000¢, debt 0¢, operating line 5,000,000¢ |
| Horizon | 365 days / 1,460 ticks, then a second year for persistence |
| Evidence classes used | `source-verified` (audit) plus targeted `bun test` regression runs (implementation pass) |

The original audit ran no `bun test` and no live model provider. The implementation pass
ran only the narrow unit tests listed in [verification.md](verification.md). `prior/` and
`probes/` did not exist in this folder and were left absent.

## Section-3 stage results

| # | Stage | Result |
|---|---|---|
| 1 | [Identity and terms](stage-1-identity-and-terms.md) | Functional — terms state-derived; rate band fixed (`OL-11`) |
| 2 | [Opening and eligibility](stage-2-opening-and-eligibility.md) | Functional — rating gate enforced on the draw (`OL-12`) |
| 3 | [Pricing and settlement math](stage-3-pricing-and-settlement-math.md) | Functional — integer-cent ledger math; rate varies with rating/standing (`OL-11`) |
| 4 | [Nightly life and deadlines](stage-4-nightly-life-and-deadlines.md) | Functional from source — accrual, day-275 rollover, day-306 covenant |
| 5 | [Cross-instrument gates](stage-5-cross-instrument-gates.md) | Functional from source — lien, covenant, insurance-maintained gates |
| 6 | [Reputation and standing](stage-6-reputation-and-standing.md) | Functional — default remembered; standing now prices the line (`OL-11`) |
| 7 | [Observation and alerts](stage-7-observation-and-alerts.md) | Functional — status/deadlines present; lender block covers borrowers (`OL-13`, `OL-16`) |
| 8 | [Failure modes and recovery](stage-8-failure-modes-and-recovery.md) | Functional — specific codes and next tools, including repayment shortfall (`OL-14`, `OL-15`) |
| 9 | [Profit, invariants and repeatability](stage-9-profit-invariants-repeatability.md) | Technical support verified; economics not re-probed (`OL-05` evidence note) |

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

### Status after the implementation pass

All nine findings (`OL-11` … `OL-19`) are **implemented and verified** by targeted
regression tests. The per-finding detail is in the "Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md).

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
