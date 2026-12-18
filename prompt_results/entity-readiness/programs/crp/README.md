# CRP conservation reserve (`crp`) entity audit

- Prompt: `prompts/plan-prompt/program-02-crp-conservation-reserve.md`
- Re-run date: 2026-12-18. Evidence frame: fixed seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (recorded for reproducibility, **not executed**).
- Method: source-first static audit of the current tree. **No dispatcher probe was run** (operator forbids test commands and runtime probing); no claim below is `runtime-probed`. No live model provider was invoked. No source, test, catalog, config or `lat.md/` file was modified.
- Claim labels: **source-verified** for every current finding; **historical** for prior-report text and prompt caveats; **committed-artifact** only where a checked-in artifact is cited as dated evidence. Nothing is presented as proof that today's dispatcher succeeds.

## Overall verdict

**Partially functional.** The core loop is present in current source: a catalog `program_eligible` parcel can be acquired at land auction, `enroll_crp` persists a `crp:<parcelId>` marker and lease restriction, `crpAnnualPaymentCents` prices from the calibrated band, and `crpRentalNight` posts once per year under a cap with a breach fine/clawback and a once-per-year marker. The published FSA signup window and the CRP acreage/spot-check gates are not wired into enrollment, the 10–15 year commitment is readout metadata only, and the breach authority ignores a cash crop that was harvested before the payment sweep (an economically exploitable compliance gap).

- **Technical support: Partially functional** — enrollment, calibrated payment, Night posting, cap, basic breach path, observation and invariants are `source-verified`; multiple advertised gates are dead or partial.
- **Economic result: Not verifiable** — no fixed-seed 365-day run was executed. A source-derived projection (below) shows the entry cost and annual rent, but neither generic profitability nor one seed establishes CRP entity profitability.

## Findings by severity

| Severity | Count | IDs |
|---|---:|---|
| Critical | 0 | — |
| High | 1 | CRP-01 |
| Medium | 4 | CRP-02, CRP-03, CRP-04, CRP-05 |
| Low | 4 | CRP-06, CRP-07, CRP-08, CRP-09 |

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and terms | Partial | [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) |
| 2 | Eligibility and enrolment | Partial | [stage-2-eligibility-and-enrolment.md](stage-2-eligibility-and-enrolment.md) |
| 3 | Acreage, deadlines and records | Partial | [stage-3-acreage-deadlines-and-records.md](stage-3-acreage-deadlines-and-records.md) |
| 4 | Payment computation | Pass | [stage-4-payment-computation.md](stage-4-payment-computation.md) |
| 5 | Night posting and once-only settlement | Partial | [stage-5-night-posting-and-once-only-settlement.md](stage-5-night-posting-and-once-only-settlement.md) |
| 6 | Live path versus advisory | Pass | [stage-6-live-path-versus-advisory.md](stage-6-live-path-versus-advisory.md) |
| 7 | Observation and alerts | Partial | [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) |
| 8 | Profit, invariants and repeatability | Not verifiable | [stage-8-profit-invariants-and-repeatability.md](stage-8-profit-invariants-and-repeatability.md) |

Complete findings register: [findings-and-fixes.md](findings-and-fixes.md) · Method and limits: [verification.md](verification.md)

## Source-derived economics snapshot (`source-verified`, not a run result)

- `crp_ready_strip_35` is 35 acres and catalog `program_eligible`; it is not in the default opening state (`scenario.ts:576-584`) and is sold only through auction `auction_crp_ready_sale`, open days 120–135, opening/reserve 6,200,000/6,300,000 cents (`catalog/data/land-auctions/auctions.json:17-26`, `catalog/data/parcels.json:52-60`).
- Annual rent = `crpAnnualPaymentCents(35)` = 35 × 26,750 = **936,250 cents/year** (band midpoint of 24,500–29,000; annual cap 5,000,000 cents does not bind) — `calibrated-finance.ts:356-365, 385-390, 416-422`.
- Payment sweep day = `crpPaymentDay()` = **275** (October) with legacy alias day 200 — `calibrated-finance.ts:392-399`, `transfers-night.ts:328-330`.
- One 365-day season therefore captures at most one 936,250-cent payment against a ~6.2M-cent entry cost; a 13-year mid-band term is published metadata, not a persisted contract. Whether the multi-season path is profitable is **not established** by this audit.
