# Operating line — individual-entity readiness audit (re-run vs current source)

Entity: `operating line`, a revolving short-term credit line. Terms `DEFAULT_PRIME_PCT = 8.0` (`engine/credit.ts:686`) and `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000` (`:78`). Re-audited 2026-11-28 against current `src/` and `lat.md/`; every prior gap re-derived, none inherited on trust.

## Verdicts
- **Overall: Partially functional.** Opening, pricing, nightly accrual, covenant/lien gates, default memory and balanced settlement are live from persisted state. Two gaps remain: lender standing does not widen the rate, and per-entity economics are not evidenced.
- **Technical support: Partial** — `creditDecision` eligibility, prime+rating pricing, `borrowOperatingLine`, lending-night accrual, `COVENANT_CHECK_DAY=306`/thresholds and lien gate are source-verified. Residual: OL-02, OL-05.
- **Economic viability: Not verifiable from source-only.** No fixed-seed public-dispatcher probe was authorized. No net-interest figure is published for this instrument.

## Re-run finding status (do not inherit stale list)
| ID | Severity | Status | Current-source basis |
|---|---|---|---|
| OL-01 | Medium | **RESOLVED** | `tools/registry/finance.ts:969,1008-1022,1051` — all override keys are gated inside `whatIf` and echoed in `ignoredArgs` otherwise. |
| OL-02 | Medium | **OPEN** | `credit.ts#creditRateBps:677` and `finance/lending-night.ts#interestAccrualNight:78-84` never read lender reputation or `reputationTermsMultiplier`. |
| OL-03 | Medium | **RESOLVED** | `finance.ts#borrowOperatingLine:238` throws `ToolInputError`; `tools/registry/finance.ts:271` returns `VALIDATION_ERROR` for non-integer amounts. |
| OL-04 | Medium | **RESOLVED** | `tools/registry/finance-credit.ts:311-325` returns `LEAD_TIME_EXCEEDS_HORIZON` before any fee posting. |
| OL-05 | Medium | **OPEN** | `README.md:3-5` limits the scripted artifact to reproducibility evidence; no seed-1 operating-line driver or published net-interest figure. |

**Open count: 2 (Medium 2, High 0, Critical 0, Low 0). Now-fixed: 3 (OL-01, OL-03, OL-04).**

## Persona / evidence basis (all stages)
| Item | Value |
|---|---|
| Seed | None executed. Runtime **not re-probed**. Reference seeds are committed artifacts only. |
| Ruleset | `standard` (default). |
| Opening scenario | `standard` (365-day, 4-phase clock). |
| Horizon | 365 days / 1460 ticks. |
| Evidence labels | `source-verified`, `committed-artifact`, `historical`, `runtime-probed` (**none**). |

## Stage documents
| Stage | File | Bottom line |
|---|---|---|
| 1 Identity and terms | `stage-01-identity-and-terms.md` | State-derived prime/cap; forged flags now ignored (OL-01 resolved). |
| 2 Opening and eligibility | `stage-02-opening-and-eligibility.md` | Eligibility/collateral gates live; horizon guard now present (OL-04 resolved). |
| 3 Pricing and settlement math | `stage-03-pricing-and-settlement-math.md` | Integer draw validated (OL-03 resolved), prime+rating priced. |
| 4 Nightly life and deadlines | `stage-04-nightly-life-and-deadlines.md` | Accrual/rollover live; disbursement horizon guard (OL-04 resolved). |
| 5 Cross-instrument gates | `stage-05-cross-instrument-gates.md` | Covenant day 306, thresholds and lien gate live. |
| 6 Reputation and standing | `stage-06-reputation-and-standing.md` | Defaults remembered; rate not widened (OL-02 open). |
| 7 Observation and alerts | `stage-07-observation-and-alerts.md` | `get_credit_status` echoes ignored args (OL-01 resolved). |
| 8 Failure modes and recovery | `stage-08-failure-modes-and-recovery.md` | Fractional/horizon faults now fail cleanly; no cash mint. |
| 9 Profit, invariants, repeatability | `stage-09-profit-invariants-and-repeatability.md` | Ledger/NAV/invariants hold; economics not evidenced (OL-05). |

## Supporting documents
- `findings-and-fixes.md` — ranked open findings, exact fixes, positive/negative regressions, now-fixed items.
- `verification.md` — evidence matrix, evidence classes, non-probes, resolved-claim diff.

## Scope guardrails observed
No source, test, catalog, config, `lat.md/`, prompt or reference artifact was modified. Sibling folders untouched. No `bun test`, check chain, live provider or dispatcher probe was run. Prior reports consulted only after current-source findings were formed.
