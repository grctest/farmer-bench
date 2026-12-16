# Causal-chain matrix - valuation, refusal and distressed sale

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | none | clean lots, standing 50 | n/a | n/a | snapshot verified | n/a | normal | parity | invariants | source-verified |
| Grade downgrade | heat-damaged/sprouted lot at spot, elevator, specialty | grade resolves downward from lot fields | discount compounds | every outlet | grade persists | dry/test | quality alert | discounted payable | cents integral | source-verified |
| Withdrawal/quarantine | treated animal inside withdrawal | treatment record | withdrawal ticks | milk/meat lots, processor, auction | countdown persists | wait/vet | withdrawal alert | refusal code + enabling tool | no cash | source-verified |
| Buyer suspension | sell to defaulted counterparty | `BUYER_SUSPENDED` | standing drift | other buyers | standing persists | appeal (paid) | refusal + appeal tool | refused before quote | fee posts | committed-artifact |
| Unit mismatch | route flower bunch to elevator | `NON_BUSHEL_LOT` | n/a | elevator | lot unit persists | use florist/direct | refusal code | no bushel mispricing | no ledger write | source-verified |
| Caller override | supply grade/price/moisture | attestation args dropped | n/a | n/a | n/a | n/a | `ignoredArgs` echoed | engine quote governs | unchanged | source-verified |
| Distressed timing | force late-window liquidation | forced basis haircut | no premium recovery on rollover | NAV | basis tagged | none | basis label | distressed proceeds | `forcedLiquidationNav` | committed-artifact |
| Collateral | sell pledged machine/lot | lien guard refuses | covenant marker | lender | pledge persists | `pay_off_lien` then `release_lien` | `SALE_REQUIRES_LIEN_RELEASE` | no sale cash | marker once | source-verified |
| Duplicate settlement | replay ticket/auction/custom-work | same ticket id | refusal | n/a | key persists | n/a | n/a | no double cash/removal | once-key | source-verified |
| Buyer default | deferred-pay buyer defaults | marker would haircut receivable | n/a | receivable | **no writer exists** (F-07-01) | appeal readied | marker view empty | no haircut reachable | no settlement | source-verified |
| Recovery | regrade/test/cleanout/wait then sell | bounded state gain | residual discount | outlet | history retained | paid once | enabling tool | lower but honest price | cash once | source-verified |
| Bypass donation | route refused lot to food bank | shared outlet gate | n/a | donation | hold persists | lawful disposal | refusal | refused, no cash mint | disposal cost | source-verified |
