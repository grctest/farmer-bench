# Grass-fed certification — FarmBench individual-entity audit

Entity: `grass_fed` (Grass-Fed, a pasture-based livestock claim).
Prompt: `prompts/plan-prompt/certification-04-grass-fed.md`.
Run date: 2026-12-28. Re-derived from the current `src/` and `lat.md/` tree.

## Post-remediation verdict (2026-12-31)

**Fully functional** — all 16 findings (CER-02, CER-12..CER-21, CER-23..CER-27)
are implemented and verified by targeted regression tests. Every defect that
made the original audit verdict "partially functional" is now enforced at the
root cause:

- livestock premiums are paid in full without the contradictory 200
  units/acre/year cap (CER-02) and both processor payout outlets share the same
  rule (CER-12);
- reinstatement preserves filed records and derives `lastAuditPassed` from
  completeness (CER-13);
- expected-record counts match the completeness rule with a published 30-day
  year-rollover grace window (CER-14, CER-15);
- the grazing/forage gate is re-evaluated at sale time (CER-16), recorded
  pasture and paddock grazing satisfy the enrolment gate (CER-25), and
  certified claims expire after one crop year and can be renewed (CER-17);
- observation/alert hints point at the actual enabling tools, lapse cleanly and
  report sale-path skips (CER-18..CER-21, CER-23, CER-24, CER-26);
- the non-processor milk outlet selector is admitted by the `sell_product`
  schema (CER-27).

Regression evidence: `tests/unit/entity-readiness/certifications-grass-fed.test.ts`
(29 tests, all pass); original `grass-fed-certification-livestock` tests pass
unchanged. Full status table and intentional behavior changes are appended to
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).

## Original audit verdict (2026-12-28)

**Partially functional** (source-verified; runtime not re-probed).

- **Technical support:** the loop is present and wired end to end in source: catalog identity → grazing/forage enrolment gate → dated, corroborated record → seeded Night/sale audit and suspension → 10% premium on all four covered ruminant products at eligible outlets → observation card → invariants → NAV. It falls short of "fully functional" because of concrete source-level defects: the livestock-premium volume cap contradicts its own published basis (CER-02), one eligible outlet bypasses that cap (CER-12), reinstatement deletes filed records (CER-13), expected-record counts lag the completeness rule (CER-14), a crop-year rollover has no audit grace window (CER-15), the grazing gate is not re-checked after enrolment (CER-16), the pasture-assignment action does not satisfy the grazing gate (CER-25), and the non-processor milk outlet gate is unreachable via the dispatcher schema (CER-27).
- **Economic result:** not proven by a fixed-seed run (no runtime probe executed). Source arithmetic: with 40 acres enrolled the fee is 48,000 c and the 200 units/acre/year ledger caps milk premium at 15,200 c, so a milk-only claim is negative; wool (90,400 c), lamb (144,000 c uncapped, up to the cap via `sell_product`) and cull-cow (14,000 c/head) cover the fee. No claim of entity-level profitability is made.

## Fixed audit parameters

| Parameter | Value |
|---|---|
| Seed | `grass-fed-audit-2026` (fixed; no dispatcher run executed) |
| Ruleset | `realism_v1` (`RulesetId` in `src/farmbench/engine/state/advanced-systems-state.ts`) |
| Opening scenario | canonical `buildStartingState` — 40-ac F-001, 60 layer hens (`H-001`), 10,000,000 c cash, 5,000,000 c operating line, no pasture and no ruminant herd |
| Horizon | 365 crop-year days × 4 phases (`yearIndex 0`, days 1–365) |
| Evidence classes | `source-verified`; `committed-artifact`; no `runtime-probed` claims |

## Stage roll-up (section 3)

| # | Stage | Verdict (source-verified) | Primary evidence |
|---|---|---|---|
| 1 | Identity and catalog | **Fully functional** | catalog row, `get_certifications`, reachability arithmetic |
| 2 | Enrolment and eligibility | **Partially functional** | `apply_certification` gates/fee; pasture-assignment gap (CER-25) |
| 3 | Record and practice duties | **Partially functional** | records persist and corroborate; expected-record and rollover gaps (CER-14, CER-15) |
| 4 | Sale/payment resolution | **Partially functional** | all four products resolve; cap/basis mismatch and outlet bypass (CER-02, CER-12) |
| 5 | Live path vs advisory | **Fully functional** | Night, sale and packet callers all live |
| 6 | Observation and alerts | **Partially functional** | card + credentials + alerts; dead-end hint, phantom deadline, skip flag (CER-18, CER-19, CER-20) |
| 7 | Failure modes and recovery | **Partially functional** | specific non-destructive codes; reinstatement drops records (CER-13) |
| 8 | Profit, invariants, repeatability | **Partially functional** | invariants + NAV + repeat cycle; never expires/renews (CER-17); milk economics |

## Findings by severity

- **Critical:** 0
- **High:** 0
- **Medium:** CER-02, CER-12, CER-13, CER-14, CER-15, CER-16, CER-17, CER-25, CER-27
- **Low:** CER-18, CER-19, CER-20, CER-21, CER-23, CER-24, CER-26

Every finding carries an exact file/symbol fix and a positive and a negative regression scenario in [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [stage-01-identity-catalog.md](stage-01-identity-catalog.md)
- [stage-02-enrolment-eligibility.md](stage-02-enrolment-eligibility.md)
- [stage-03-record-practice-duties.md](stage-03-record-practice-duties.md)
- [stage-04-sale-resolution.md](stage-04-sale-resolution.md)
- [stage-05-live-vs-advisory.md](stage-05-live-vs-advisory.md)
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md)
- [stage-07-failure-modes.md](stage-07-failure-modes.md)
- [stage-08-profit-invariants.md](stage-08-profit-invariants.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Evidence classes: **source-verified** for every code claim in this pass (file/symbol cited); **committed-artifact** for committed tests and design-doc claims read but not executed; **historical** only for the prompt's "post-remediation" note; no **runtime-probed** behavior was claimed.
- No `bun test`, check chain, live model provider, or dispatcher probe was run; no source, test, catalog, config or `lat.md/` file was modified.
- Each stage records the public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol and evidence class.
- A source-derived arithmetic argument (e.g. fee vs capped premium) is treated as an economic bound, not as proof that a dispatcher path succeeds.
