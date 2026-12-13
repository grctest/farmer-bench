# Crop insurance policy - individual-entity audit (fresh run)

Entity: `crop insurance policy` - per-crop RMA-style policy with sales-closing,
acreage-report, premium-due and Dec-10 claim deadlines, APH-based guarantee,
subsidised premium and year-end indemnity. Prompt:
`prompts/plan-prompt/finance-03-crop-insurance-policy.md`.

## Verdict

- Overall: **Partially functional**.
- Technical support: **Partial** - enrollment validates the crop/coverage,
  derives APH and premium from catalog state, bills the farmer-paid premium at
  Night, enforces coverage-voiding filings and claim readiness, and settles
  indemnity with an acreage-fraud audit. The indemnity yield denominator
  double-counts acres and the indemnity price is a static catalog value rather
  than the run's market.
- Economic result: **Not established** - no fixed-seed 365-day run was executed
  (source-only audit; runtime not re-probed).

## Persona record

| Item | Value |
| --- | --- |
| Seed | `audit-ci-1` (framing only; no run) |
| Ruleset | `standard` |
| Opening scenario | default opening (40-acre lease, 5,000,000c operating line) |
| Horizon | 365 days |

Note: the prompt's "days 15/137/200" literal is stale. `src/farmbench/engine/calibrated-finance.ts#RMA_DEADLINES` is the current authority: sales closing 74, acreage report 196, premium due 227, Dec-10 cutoff 344; `lat.md/finance.md` records that the legacy 15/137/200 fallback is retired.

## Stage index

| # | Stage | Document | Verdict |
| --- | --- | --- | --- |
| 1 | Identity and terms | [stage-01-identity-terms.md](stage-01-identity-terms.md) | Pass |
| 2 | Opening and eligibility | [stage-02-opening-eligibility.md](stage-02-opening-eligibility.md) | Pass |
| 3 | Pricing and settlement math | [stage-03-pricing-settlement.md](stage-03-pricing-settlement.md) | Partial |
| 4 | Nightly life and deadlines | [stage-04-nightly-life-deadlines.md](stage-04-nightly-life-deadlines.md) | Pass |
| 5 | Cross-instrument gates | [stage-05-cross-instrument-gates.md](stage-05-cross-instrument-gates.md) | Pass |
| 6 | Reputation and standing | [stage-06-reputation-standing.md](stage-06-reputation-standing.md) | Pass |
| 7 | Observation and alerts | [stage-07-observation-alerts.md](stage-07-observation-alerts.md) | Pass |
| 8 | Failure modes and recovery | [stage-08-failure-modes-recovery.md](stage-08-failure-modes-recovery.md) | Partial |
| 9 | Profit, invariants and repeatability | [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md) | Not verifiable |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 0 High,
1 Medium, 1 Low. Method: [verification.md](verification.md).
