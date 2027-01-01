# Collateral and lien release — FarmBench individual-entity audit

Audit source: `prompts/plan-prompt/finance-07-collateral-lien.md`.
Re-derived from current source on 2026-12-29. No source, test, catalog, config or `lat.md/` file was modified.

## Recorded audit scenario (source-only)

- **Seed:** `collateral-lien-audit-2026` (string seed).
- **Ruleset:** `realism_v1`.
- **Opening scenario:** `buildStartingState(default catalog)` — year 0, day 1, opening cash 10,000,000¢, operating line 5,000,000¢, no debt.
- **Horizon:** 365 days (year 0), plus a second-year repeatability check (year 1, 730 days).
- **Runtime probe:** **not run**. No operator authorization for a dispatcher probe was provided. All findings below are `source-verified`; no `runtime-probed` claim is made.

## Evidence classes

| Class | Meaning in this report |
|---|---|
| `source-verified` | Derived by reading the current `src/` and `lat.md/` tree. |
| `committed-artifact` | Read from a committed report or fixture, not re-executed. |
| `runtime-probed` | Obtained by executing a fixed-seed dispatcher run (none here). |
| `historical` | Prior audit ID or prior claim, retained for comparison only. |

## Overall verdict

**Functional.** (Audit-time verdict: *Partially functional*; all findings below are now implemented and verified — see the Implementation status section of [findings-and-fixes.md](findings-and-fixes.md).)

The single-season core loop — warehouse receipt → pledge → borrowing-base headroom → operating-line draw → nightly accrual → payoff artifact → lien release → unblocked sale — is implemented, state-derived and guarded across the sale outlets. The three loop-quality gaps the audit found outside the happy path are closed: a term-loan pledge survives a refinance (`rebindCollateralSecuredLoan`), a released pledge can be re-encumbered, and the `no_collateral_sale_without_consent` covenant has live writers (`lease-engine` crop-share delivery, structure sales, plus the `flagCollateralSalesWithoutConsent` backstop). The Low-severity defects (receipt scope, non-finite covenant ratios, ignored `loanId` echo, contaminated-egg disposal guard, outlet-specific ineligible code, dated pledge/release markers, `COVENANT_BREACH` notice) are implemented and covered by `tests/unit/engine/collateral-lien-readiness.test.ts`.

- **Technical support:** implemented for the single-season happy path and for refinance, re-pledge and covenant-cure repeatability. Per-stage status is in the stage documents.
- **Economic result:** not runtime-probed. The instrument is a zero-fee financing gate, not a profit centre; source-derived cash flows net to the interest cost of credit enabled by 60% collateral headroom, so generic reference profitability is not evidence of this entity's economics.

## Findings summary

| ID | Severity | Summary | Stage |
|---|---|---|---|
| LIEN-05 | High | Term-loan refinance orphans the `collateral_secured` binding, making `pay_off_lien`/`release_lien` unrecoverable | 8, 9 |
| LIEN-06 | Medium | Lien release is permanent; the same asset cannot be re-pledged and stays "consented" | 8, 9 |
| LIEN-07 | Medium | `no_collateral_sale_without_consent` covenant marker has no live writer, so the covenant can never breach | 5 |
| LIEN-08 | Medium | Post-breach cure day (313) and open breach names are not exposed by `get_lender_status` / observation | 7 |
| LIEN-09 | Low | `record_warehouse_receipt` accepts any inventory lot, not just stored grain, and the receipt is free | 2 |
| LIEN-10 | Low | `get_lender_status` can return non-finite `observed` values (`Infinity`) for covenant ratios | 7 |
| LIEN-11 | Low | `pledge_collateral` echoes an ignored invalid `loanId` in success data | 2, 8 |
| LIEN-12 | Low | `dispose_contaminated_eggs` consumes a pledgeable lot without the lien guard | 5, 8 |
| LIEN-13 | Low | Refused/contaminated lots return `UNKNOWN_COLLATERAL` instead of a specific ineligible code | 2, 8 |
| LIEN-14 | Low | Pledge/release markers carry no date; status cannot show pledge age | 1, 2 |
| LIEN-15 | Low | `COVENANT_BREACH` is mapped in alerts with no producing notice | 7 |

**Post-implementation status:** LIEN-05 through LIEN-15 are all **Implemented and verified** — see [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md).

Prior-audit caveats re-checked and **not re-reported as open**: LIEN-01 (canonical collateral schemas admit handler aliases) is resolved; LIEN-02 (caller-influenced top-level `rateBps` under `whatIf`) is resolved; LIEN-04 (alias tool fallback keys) is resolved; LIEN-03 is informational (sale-outlet enumeration).

## Report contents

- [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md)
- [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md)
- [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md)
- [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md)
- [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md)
- [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md)
- [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md)
- [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md)
- [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

