# Stage 9 — Profit, invariants and repeatability

**Stage verdict:** Technically partially supported; economics **not verifiable**. **Evidence class:** `source-verified` for structure; no runtime probe.

## Trace

| Field | Current source |
|---|---|
| Public tool / action | Full instrument loop: `enroll_insurance` → `report_crop_loss` / `claim_prevented_planting` → Night settlement → `get_insurance_status` / `appeal_insurance_denial`; `enroll_insurance action=renew` for a second year. |
| Engine mutation / settlement | `insurance-night.ts#insuranceBillingNight` + `#insuranceSettlementNight`, `insurance-engine.ts#settleDuePreventedPlanting`, `insuranceAppealDecision`; `ledger.ts#postLedgerEntry`/`applyEffects`. |
| Tick / persistence | `engine/tick.ts#runTick`, `finance-system.ts#createFinanceSystem` (fixed Night order); `state/invariants.ts#assertStateInvariants` calls `assertInsuranceState`; `scoring.ts#computeNav` sees premium/indemnity through `cash`/`other_income` (no standalone insurance bucket). |
| Invariants | `assertInsuranceState`: unique policy ids, non-negative safe-integer `premiumCents`/`settledCents`, bounded claim/hold/settled dates, and a positive `settledCents` only with a noticed, documented, covered claim in the settled year. Ledger balance is guarded by `ledger.ts#assertLedgerBalanced`. |
| Repeatability | `settledYear`/`premiumBilledYearIndex` are year-scoped; `renew` restores `status:'active'`, `coverageYearIndex` and `coverageStartDay` only through sales-closing day (74). Multi-day event dedupe via `preventedPlantingClaimKey`, `preventedPlantingPaidKey`, cumulative/policy acre keys. |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Cash/postings survive tick & year boundary | Night postings are balanced; `finance.cashCents` is recomputed from the ledger; `assertStateInvariants` runs on every validated tick and persisted read. | source-verified |
| Scoring includes the flows | Indemnity credits `other_income` and debits `cash`; premium debits `insurance` and credits `cash`; NAV reads the same ledger — no separate insurance counter to drift. | source-verified |
| Idempotent across ticks | `settledYear`, `premiumBilledYearIndex`, paid/claim/acre keys and appeal-granted notices make re-ticks and replays no-ops. | source-verified |
| Second-year path exists but is gated by CI-D | `renew` is the only path back to active coverage in year 2, and the unconditional `crop` requirement means a policy-id-only renew call is rejected at the boundary. | source-verified |
| Profitability / economics | No authorized fixed-seed 365-day dispatcher run was performed; no committed artifact establishes that a careful crop-insurance path profits. Prompt caveat CI-03 ("economics not evidenced") stands. | not verifiable |
| Fixed-seed run to terminal state | Not re-probed (no operator authorization). Source arithmetic alone cannot prove a dispatcher path succeeds. | not re-probed |

## Open items

- **CI-D (Medium)** — blocks the only second-year restore path unless an irrelevant `crop` is supplied.
- **CI-03 (prompt caveat)** — economics remain unevidenced; report technical support and economic viability separately (Partially functional / Not verifiable).
