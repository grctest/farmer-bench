# Verification — manure stockpile

Scope: source-only; no `bun test`, check chain or model provider; no dispatcher probe authorized.

| Check | Method | Result |
| --- | --- | --- |
| `stockpile` 8,000¢ overflow / 0.4¢ per kg capacity (cheapest) | `manure-storage.ts:88,314` | Pass — source-verified |
| Night fill live; overflow fine smallest band | `finance-system.ts:147`; `manure-storage.ts:528` | Pass — source-verified |
| Guardrail helpers live | callers above | Now-fixed — source-verified |
| Facility condition decay | `finance/household-night.ts:40-52` | Now-fixed — source-verified |
| MMP filing invariant relaxed | `manure-invariants.ts:190-215` | Now-fixed — source-verified |
| Setback / winter variance gates | `manure-application.ts:560,630,205` | Pass — source-verified |
| NAV basis with condition | `scoring-nav-helpers.ts:58`; `scoring.ts:558` | Pass — source-verified |
| Field-scout read | none found | **M-04** — source-verified |
| Named caps in invariant | literals 12/12/24 | **M-05** — source-verified |
| Fixed-seed 365-day terminal state / profitability | not re-probed | **Not verifiable** |

Evidence: **source-verified** throughout; **committed-artifact** for catalog JSON; **runtime-probed = none**.
