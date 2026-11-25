# Stage 5 — Vet interplay

## Stage verdict: Partially functional

`call_vet`, `pregnancy_check`, `assist_birth` and `treat` share withdrawal state and ledger-derived cash with routine work, but no single view correlates routine treatments and vet treatments.

## Scope

Trace `call_vet`, `pregnancy_check`, `assist_birth` and `treat` alongside routine work, including ledger-derived cash and shared withdrawal state.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `manage_livestock` husbandry action table: `callVetLivestock` (816), `pregnancyCheckLivestock` (578), `assistBirthLivestock` (648), `treatLivestock` (924) | source-verified |
| Provider schema/fallback/aliases | `action`, `herdId`/`herd_id`, `pathogen`, `method`, `operatorId` | source-verified |
| Dispatcher validation | herd prerequisite and phase gating | source-verified |
| Handler | fees post from fresh ledger via `accountBalanceCents`, satisfying the cash invariant (CHANGELOG entry confirms fix) | source-verified |
| Engine | `recordTreatment` (livestock-health.ts:32) and `withdrawalTicksRemaining` (63) shared by routine complications and vet actions | source-verified |
| Sale gate | `livestockSaleGate` (livestock-sale-gate.ts:121) and `matchingWithdrawalActive` (food-safety.ts:65) block products | source-verified |
| Persisted state/invariants | `herd.treatments` under `assertLivestock` | source-verified |
| Observation | generic `withdrawal:` alert but no procedure/vet correlation | source-verified |
| Ledger/NAV/scoring | vet fees to `veterinary`/`cash` | source-verified |

## Positive path

A routine complication and a vet treatment both create withdrawal records; every livestock sale outlet consults the same longest-withdrawal truth.

## Negative/guard path

Under withdrawal, `sell_product`/`send_to_processing` reject the product until ticks expire.

## Findings

- No new defect independently confirmed. The shared withdrawal/ledger truth is intact; the observability gap is recorded as RP-01/RP-03.

Source label: source-verified throughout. No runtime probe was run.
