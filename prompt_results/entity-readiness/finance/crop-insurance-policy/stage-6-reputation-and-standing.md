# Stage 6 — Reputation and standing

**Stage verdict:** Not functional for this instrument (standing-neutral by documented decision). **Evidence class:** `source-verified`; prompt caveat `historical`.

## Trace

| Field | Current source |
|---|---|
| Public tool / action | `get_insurance_status` publishes `adjusterService: INSURANCE_ADJUSTER_SERVICE`; `get_reputation` can read other counterparties. No insurance tool writes standing. |
| Exact schema | `COUNTERPARTY` keys: `elevator`, `elevatorStaff`, `processor`, `landlord`, `vet`, `agronomist`, `cropConsultant`, `nutritionist`, `contractor`, `beekeeper`, `workers`, `regulator`, `coop`, `coopContract`, `inputSupplier` — **no insurance/adjuster key**. |
| Handler / engine | `reputation.ts#reputationPriceMultiplier`, `#reputationTermsMultiplier`, `#reputationServiceFeeMultiplier`, `#recordDefaultReputation`, `#getReputationScore`. Used by buyers, consultants, contractors, input suppliers, lender. |
| Insurance counterparty | `insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE` (`id: 'farmbench:insurance-adjuster'`, `standingNeutral: true`) — "records the audit decision not to invent a cosmetic reputation effect." |
| Persisted state | `state.reputation` keyed by `COUNTERPARTY.*` and `LENDER_REPUTATION_KEY`; no adjuster key is written by insurance flows. |
| Observation | `get_insurance_status` description: "The adjuster is standing-neutral by design." |
| Ledger/NAV | Fraud fine posts to `fines`/`cash`/`accounts_payable` but no standing delta is recorded. |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Reputation multipliers exist and are state-derived | `reputationPriceMultiplier` (0.95–1.05, 50→1.0), `reputationTermsMultiplier`, `reputationServiceFeeMultiplier`; callers pass `getReputationScore(state, key)` and never caller labels (e.g. `buyer-standing.ts`, `consultation.ts`, `credit.ts`). | source-verified |
| Defaults are remembered elsewhere | `recordDefaultReputation` called by `credit.ts` (~672) for lender defaults; not called by any insurance path. | source-verified |
| Insurance terms do not use standing | `enroll_insurance` derives premium/price/subsidy solely from `RMA_CROP_PROFILES`/`INSURANCE_RATES`; no `reputation*` call in `insurance-engine.ts` or `registry/insurance.ts`. | source-verified |
| Fraud is not remembered as a default | `insuranceSettlementNight` fraud branch posts the fine and a notice but never calls `recordDefaultReputation` or adjusts any counterparty score. | source-verified |
| Adjuster standing neutrality is an explicit product decision | `INSURANCE_ADJUSTER_SERVICE.standingNeutral = true` with comment; `get_insurance_status` description repeats it. Prompt caveat CI-04 flags this as a high-priority caveat; stage 6 of the prompt asks for standing-derived terms and remembered defaults. → **CI-C**. | source-verified / historical (prompt caveat) |

## Open items

- **CI-C (High)** — either implement a persisted insurance-adjuster standing (premium/service fee multiplier and `recordDefaultReputation` on fraud) or confirm the neutrality decision and mark stage 6 "not applicable with documented rationale". See `findings-and-fixes.md`.
