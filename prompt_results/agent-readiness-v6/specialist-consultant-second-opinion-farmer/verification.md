# Verification

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## Verified (source-verified)

- `requestConsultation` derives the fee from `SPECIALISTS`, rejects duplicate briefs/keys and posts one balanced ledger entry.
- `advanceConsultationNight` resolves replies on the arrival day with bounded confidence/suggestion and never reads hidden farm truth.
- `contractReviewBlock` and `unionRepLabourBlock` are consumed in live sale/payroll handlers (`markets.ts`, `market-channels.ts`, `labor-payroll.ts`).
- `request_consultation` alias is provider-visible (`registry.ts:858`), so F111-02 from the dated note is resolved and not re-reported.
- `resolveSecondOpinion`'s `secondId` branch has no registry caller.

## Not verified

- Runtime confidence draws for a given seed (no dispatcher probe).
- Whether a 365-day season can book two same-topic replies given `MAX_CONSULTS_PER_SPECIALIST = 6` and lag - source says yes for 2-6 day lags, not run.

## rg queries used

- `contractReviewBlock|unionRepLabourBlock` in `src/farmbench`
- `consultationAliasToolEntries|consultationToolEntries|CONSULTATION_TOOL_ALIASES` in `src/farmbench`

## Evidence summary

Source-verified: 3 findings (2 Medium, 1 Low). No runtime-probed claims.

## Verdict

Partially functional - advice is buyable, bounded and gated into real sale/payroll outcomes; second-opinion reconciliation is not reachable and the contract gate is unscoped.
