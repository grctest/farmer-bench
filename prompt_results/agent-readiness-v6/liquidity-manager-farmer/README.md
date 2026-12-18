# Liquidity-manager farmer - agent readiness audit (v6)

One narrow strategy is audited here: a **cash-flow guardian** whose edge is solvency - reading the payable
wall, projecting cash flow, and using the operating line and term credit to stay liquid without tripping
covenants or bankruptcy.

## Metadata

| Item | Value |
| --- | --- |
| Audit date | 2026-12-18 |
| Audit mode | Source-only. No tests, no full check chain, no live model provider, no dispatcher probe (operator constraint) |
| `rulesetId` | `realism_v1` (`resolveRunConfig` forces it) |
| Opening scenario id | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks (`DAYS_PER_CROP_YEAR`, `TICKS_PER_CROP_YEAR`) |
| Seed | No run was executed. Where committed numbers are quoted, the artifact's own seeds are named (`scripted_farm_year`, seeds 1/2/3) |
| Working directory | `/workspace/farmer-bench` |
| Source revision | Working tree as found; no git repository metadata in the workspace |

## Verdict

| Dimension | Verdict |
| --- | --- |
| Overall | **Partially functional** |
| Technical support | **Partially functional** - one Critical public-schema blocker (operating-line repayment), plus High defects in the lender-package and credit-underwriting paths |
| Economic result | **Not established** (not verifiable source-only). No committed evidence of a solvent-and-profitable 365-day liquidity-manager path exists; the only committed 365-day economic artifact is unprofitable on all three seeds |

This is a source audit. Per the audit prompt, source-derived arithmetic can prove an impossibility or a defect,
but it cannot prove that a dispatcher path succeeds. No runtime behavior in this report is claimed as
**runtime-probed**.

## Evidence classes used

- **source-verified** - read directly from current source and re-derived by reading the code path.
- **committed-artifact** - read from a committed artifact (`docs/reference/*`, `docs/reference/tools/*`); dated
  evidence, not proof that today's source behaves identically.
- **runtime-probed** - none. No dispatcher probe was authorized or run.
- **historical** - prior-audit leads only (e.g. V34-01/02/03 in the prompt's implementation notes); never used to
  establish current status.

## Stage documents

| # | Stage | Document | Stage result |
| --- | --- | --- | --- |
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Functional, Low gaps |
| 2 | Projection | [02-projection.md](02-projection.md) | Partially functional |
| 3 | Borrowing | [03-borrowing.md](03-borrowing.md) | Partially functional |
| 4 | Servicing | [04-servicing.md](04-servicing.md) | Partially functional - Critical blocker on `repay_operating_line` |
| 5 | Covenants | [05-covenants.md](05-covenants.md) | Partially functional |
| 6 | Alerts | [06-alerts.md](06-alerts.md) | Partially functional |
| 7 | Solvency | [07-solvency.md](07-solvency.md) | Not verifiable economically; technical partial |

Findings with exact fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
Method, evidence inventory and reproducibility notes: [verification.md](verification.md).

## Headline findings

| ID | Severity | Summary |
| --- | --- | --- |
| LM-01 | Critical | `repay_operating_line`'s exported schema omits `amountCents`; the only advertised call shape cannot repay |
| LM-02 | High | Filing the lender package during the day 1-30 review window persists a **zero** operating-line limit on the canonical opening state |
| LM-03 | High | Five of six lender-package documents are accepted as caller labels with no state evidence |
| LM-04 | High | Storage-facility 15% down payment (and the equipment-term down payment) is advertised but never collected or checked |
| LM-05 | High | `get_lender_status` what-if is unreachable through its exported schema, and mixes recorded with hypothetical fields when invoked directly |
| LM-06 | Medium | The payable wall and cash projection omit recurring Night cash charges (upkeep reserve, carry) and accounts payable |
| LM-07 | Medium | `get_financial_report`'s exported schema omits `days`, `category` and `monthly`, which its handler implements |
| LM-08 | Medium | `get_credit_status` derives different prerequisites than `request_credit` (storage, supplier hold, default amount) |
| LM-09 | Medium | `sell_product`, donation and finished-good disposal skip the lien sale guard other outlets enforce |
| LM-10 | Medium | Bankruptcy reached in normal play is classified `round_budget` and excluded from ranking even though `bankrupt` is rankable |
| LM-11 | Medium | A term-loan default is terminal but has no direct notice, and cannot be repaid once the bankruptcy gate closes |
| LM-12 | Medium | `MAINTENANCE_DEFERRED` and `UPKEEP_DEBT_ACCRUAL` notices carry no enabling tool |
| LM-13 | Medium | Pledged grain supports both the borrowing base and the draw-time headroom at 60% each |

Low findings LM-06b, LM-11b and LM-14 through LM-24 are listed in the stage documents and in
[findings-and-fixes.md](findings-and-fixes.md).

## What was not done

- No `bun test`, no `bun run check`, no `bun run reference:check`.
- No dispatcher probe, scripted run, lifecycle driver, or live model provider.
- No source, test, catalog, configuration or `lat.md/` file was modified.
- `plans/` and `deferred/` were not read.
