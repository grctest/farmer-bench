# Stage 4 — Worst time to engage and window consequences

**Bottom line:** Real consequences exist only after a package has been filed and a covenant actually breaches at/after day 306: a 25,000¢ per-breach waiver fee, a persisted +1 pt spread step-up, a cure-by-306 notice, a day-275 line freeze on failed rollover, and a default after day 306. Late filing is free, and — more seriously — filing **nothing** skips covenant checking and rollover refusal entirely. **Partially functional, with a material economic bypass.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `file_lender_package(documents)`; `get_lender_status(whatIf, day, filedDocuments, openBreaches, …)`; `pledge_collateral`, `release_lien`, `pay_off_lien` | `finance-credit.ts:437-479,528-796`; `tools/registry/finance.ts:875-1006` | SV |
| Registration / availability predicate | M/A/E mutations; `get_lender_status` is phase `*` | `finance-credit.ts:437-441`; `finance.ts:877-881` | SV |
| Handler | Package writes keys idempotently; `get_lender_status whatIf` can display an arbitrary `day`, `filedDocuments` and `openBreaches` but never mutates state | `finance-credit.ts:460-478`; `finance.ts:913-974` | SV |
| Engine mutation | `checkLenderCovenants`: at `day >= 306`, clears current-year breach markers, posts waiver fee, adds `lender_cure_by:<year>:306`, adds `lender_spread_step_up_pts`, emits notice; past 306 adds `covenant_default:<year>` and may set `defaultedLoanId`. `rolloverOperatingLine` runs only on day 275 and freezes the line when rollover is refused | `lender.ts:689-804,811-847` | SV |
| Scheduler / Night caller | Both functions are called from `covenantsNight` after settlement sweeps | `lending-night.ts:131-177`; `finance-system.ts:136-138` | SV |
| Persisted state + invariants | Waiver/default/cure/breach markers and step-up funds key survive ticks; `defaultedLoanId` must name a live term loan | `lender.ts:741-754,774-786`; `invariants.ts:731-738` | SV |
| Observation / alert | `COVENANT_WAIVER`, `COVENANT_DEFAULT`, `OPERATING_LINE_FROZEN` notices map to `get_lender_status`; day 275/306 deadlines published | `lender.ts:755-765,787-797,835-845`; `observe-alerts.ts:681-704,1510-1513` | SV |
| Ledger / NAV settlement | Waiver posts `professional_fees` debit / `cash` credit; freeze changes `finance.operatingLineCents` only (no ledger posting); default changes no cash | `lender.ts:717-740,825-834` | SV |
| No-package bypass | Both `checkLenderCovenants` and `rolloverOperatingLine` return state unchanged when `lenderFiledDocuments(...).length === 0`; `operatingLineRollover` would refuse an incomplete package, but is never reached without a filing | `lender.ts:694-696,818`; `operatingLineRollover` at 606-636 | SV |
| Arithmetic | Waiver fee = 25,000¢ × breach count (`covenantRemedy`), step-up +1 pt per breach year, never decremented on cure | `lender.ts:338-356,750-753`; `lending-night.ts:66-74` | SV-arith |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| 25,000¢ waiver + 1 pt step-up + cure by 306 | SV | `lender.ts:338-356,716-754` |
| Day-275 freeze on failed rollover | SV | `lender.ts:811-847` |
| Rollover refuses incomplete package / open breach | SV — but only when a filing exists | `lender.ts:606-636,818-824` |
| Late filing penalised | **Fails** | No day input in `file_lender_package` (`finance-credit.ts:443-479`) |
| No caller can backdate | SV (safe) | No day argument; `whatIf.day` is read-only |
| No filing avoids all consequences | SV | `lender.ts:694-696,818` |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | Night functions run |
| Effective | Partial | Real breach/freeze effects, but the no-package path is strictly better (FL-02) |
| Observable/recoverable | Pass | Specific notices and status |
| Settled/durable | Partial | Stale breach markers and step-up survive cure/year boundary (FL-10) |
| Repeatable/economical | Fail | Late filing and no filing carry no cost |

Related findings: **FL-02**, **FL-03**, **FL-10**.
