# Stage 3 — Pricing and settlement math (crop insurance)

Verdict: **pass** — `indemnityCents` is live at year-end settlement and uses persisted APH/coverage/harvest price; prevented planting settles from a persisted scheduled item. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `indemnityCents` exists and is bounded | source-verified | `insurance-engine.ts:191-199` | pass |
| Live caller in year-end settlement | source-verified | `finance/insurance-night.ts:233-238` | pass |
| `preventedPlantingCents` 0.55, crop-specific via `preventedPlantingCentsForCrop` | source-verified | `insurance-engine.ts:202-221` | pass |
| Prevented-planting claim settles once from `scheduled` | source-verified | `insurance-engine.ts#settleDuePreventedPlanting:311-368` | pass |
| Fraud guard on insured acres > 105% planted | source-verified | `insurance-night.ts:184-231` | pass |
| Double-pay guard `settledYear` | source-verified | `insurance-night.ts:137` | pass |

## Full trace

- **Public tool/action + schema:** `claim_prevented_planting`, `report_crop_loss`, `appeal_insurance_denial`, `get_contract_terms`-style read via `get_insurance_status`.
- **Registration/availability:** four insurance tools, each once; phase M/A/E.
- **Handler:** `insurance.ts:169-...` (loss), `:356-...` (prevented planting), `:495-...` (appeal).
- **Engine mutation:** scheduled prevented-planting item; year-end policy `settledYear`/`settledCents`.
- **Scheduler/Night:** `settlementSweepsNight` calls `settleDuePreventedPlanting` (`lending-night.ts:112`); `insuranceSettlementNight` runs day 365.
- **Persisted state/invariants:** policy claim fields, notice ids via `uniqueNoticeId`; no double settle.
- **Observation/alert:** `INSURANCE_PREMIUM_DUE`, `INSURANCE_FRAUD`, `INSURANCE_CLAIM_BLOCKED`, denial notices with enabling tools.
- **Ledger/NAV:** indemnity debits cash, credits `other_income`; premium debits `insurance`, credits cash.
- **Fix refs:** none blocking.
