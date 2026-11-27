# Stage 5 — Clawback and NAV (`eco-carbon-cover`)

Verdict: **partially functional** (EC-02, EC-03). Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Clawback math | `ecosystemPermanenceClawback`: under `permanenceYears` → `paid × 2` with `permanence_breach`; else reversal % of paid | `engine/ecosystem-markets.ts:586–625` |
| Live caller | `cancel_ecosystem_enrollment` calls `cancelEcosystemEnrollmentRecord` and posts the clawback as a `fines` debit / `cash` credit | `tools/registry/programs.ts:940–995` |
| NAV once | `ecosystemCreditsNavCents` counts verified unsettled records; settlement stamps `note` so they drop out | `ecosystem-markets.ts:391–409`; `engine/scoring.ts:592–698` |
| EC-02 | Clawback is a fine only; the previously booked `other_income` payment is not reversed, and 10-year permanence vs 1-year contract triggers `paid×2` on any early exit | `ecosystem-markets.ts:595–607`; `advanced-systems.ts:1634–1659` |
| EC-03 | No verification deadline is disclosed by enrollment or verification responses | `programs.ts:895–901`; `advanced-systems.ts:1583–1588` |

## Complete trace

- **Tool/action**: `cancel_ecosystem_enrollment`, `verify_ecosystem_credits`, `settle_ecosystem_credits`, `get_nav`.
- **Registration**: cancel at order 24.5 in `programsToolEntries`; verify/settle at orders 124/125 in `advancedSystemsToolEntries`.
- **Execution**: cancel marks record `cancelled`, zeroes `creditsIssued`, posts fine, and adjusts processor standing.
- **Scheduler/Night**: expiration/auto-settlement at term end; no separate clawback Night sweep.
- **Persisted state/invariants**: record status and fine ledger persist.
- **Observation**: cancel returns `clawbackCents`, `reason`, before/after standing; no due-verification deadline.
- **Ledger/NAV**: payment booked once as other income; fine booked once as `fines`.
- **Exact fixes**: (EC-02) add an `other_income` reversal credit/debit pair alongside the fine when a verified record is cancelled within permanence, and publish the effective clawback in the enrollment response; (EC-03) return `verificationDueDay` from `enroll_ecosystem_market_season` and add it to `buildObservation` deadlines.
- **Positive regression**: a cancelled verified record reverses its payment, posts the published clawback and shows the due deadline before cancellation.
- **Negative regression**: a record cancelled after full permanence years has zero clawback and unchanged payment.
