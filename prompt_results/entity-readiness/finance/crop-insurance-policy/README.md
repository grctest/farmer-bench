# Crop insurance policy — FarmBench individual-entity audit

Source-first audit of the `crop insurance policy` instrument (a per-crop RMA-style policy with sales-closing, acreage-report, premium-due and Dec-10 claim deadlines plus a prevented-planting path). Re-derived on 2026-12-29 from the current `src/` and `lat.md/` tree.

## Verdict

**Fully functional — all twelve findings implemented and verified.** The original 2026-12-29 audit was source-verified only; the 2026-01-01 implementation pass fixed every reported finding (CI-05..CI-16) and verified each with targeted tests (see [Implementation status](findings-and-fixes.md#implementation-status-2026-01-01)).

- **Technical support:** the open → premium bill → claim notice → year-end settlement → observation loop is implemented and wired through the tool registry, Night finance, ledger, invariants and observation. All reported defects are resolved: the denial appeal resolves across the crop-year boundary, the payable wall shows the producer-paid premium once and excludes lapsed policies, the `enroll_insurance` schema no longer requires `crop` on cancel/renew and echoes the ignored caller premium/deadline keys, the policy `fields` scope the year-end yield, hyphenated policy ids survive prevented-planting recompute, `report_crop_loss` requires persisted loss evidence, `get_insurance_status` publishes claim counts/next actions and the prevented-planting factor, `MISSING_DOCUMENT` names the missing document and its tool, the sales-closing marker is year-scoped, and a fraud finding records a persisted insurer standing consequence.
- **Economic result:** not evidenced by a fixed-seed 365-day dispatcher run; the source-derived arithmetic in the stage reports is unchanged and the unit regressions in [Implementation status](findings-and-fixes.md#implementation-status-2026-01-01) cover the contract behavior.

## Audit context (intended scenario; not runtime-probed)

| Item | Value |
|---|---|
| Seed | `ci-audit-2026` (intended) |
| Ruleset | `standard` |
| Opening scenario | default `buildStartingState` |
| Horizon | 365-day crop year 0, repeated into year 1 |
| Evidence classes | `source-verified` for every source claim; no `runtime-probed` claims |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md)
- [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md)
- [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md)
- [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md)
- [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md)
- [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md)
- [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md)
- [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md)
- [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md)

## Finding summary

| ID | Severity | Finding |
|---|---|---|
| [CI-05](findings-and-fixes.md#ci-05) | High | `appeal_insurance_denial` cannot find a day-365 settlement denial after the year rolls over |
| [CI-06](findings-and-fixes.md#ci-06) | High | Payable wall double-applies the premium subsidy, understating the crop premium |
| [CI-07](findings-and-fixes.md#ci-07) | Medium | `enroll_insurance` schema requires `crop` for cancel/renew and contradicts the documented corn default |
| [CI-08](findings-and-fixes.md#ci-08) | Medium | No insurance counterparty standing, fraud record or default consequence |
| [CI-09](findings-and-fixes.md#ci-09) | Medium | `enroll_insurance` schema exposes caller `premiumCents` and deadline keys that the handler silently ignores |
| [CI-10](findings-and-fixes.md#ci-10) | Medium | Payable wall reports a lapsed prior-year policy premium as due |
| [CI-11](findings-and-fixes.md#ci-11) | Medium | `report_crop_loss` trusts an unevidenced caller `lossDay`, letting an early filing satisfy the 72-hour notice |
| [CI-12](findings-and-fixes.md#ci-12) | Medium | Policy `fields` are persisted but ignored by year-end yield and settlement aggregation |
| [CI-13](findings-and-fixes.md#ci-13) | Low | Prevented-planting settlement recompute parser fails for hyphenated policy ids |
| [CI-14](findings-and-fixes.md#ci-14) | Low | `get_insurance_status` omits documented crop-claim count and per-policy next-action data |
| [CI-15](findings-and-fixes.md#ci-15) | Low | `MISSING_DOCUMENT` refusal does not name the enabling document tool |
| [CI-16](findings-and-fixes.md#ci-16) | Low | The sales-closing compliance marker is not year-scoped |

## Prior findings / notes

- `CI-01` (74/196/227 deadlines) and `CI-02` (fraud fine cash shortfall to payables) are present in the current source and are not re-reported as open.
- `CI-03` (economics not evidenced) and `CI-04` (adjuster standing-neutral) remain open as [CI-03-related evidence in stage 9](stage-9-profit-invariants-repeatability.md) and [CI-08](findings-and-fixes.md#ci-08).

