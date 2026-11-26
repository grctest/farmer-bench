# Stage 9 — Interaction with fields, herds, machines and staff

**Bottom line:** Credit touches ledger, collateral, liens and sale eligibility; it does not mutate crop biology, herd state, machine capacity or labour. Pledging resolves machine/structure/lot ids without changing crop inventory. The lien sale gate is wired at most outlets, but `sell_structure` and `settle_specialty_contract` omit it, so a pledged structure or pledged grain lot can be sold without lender consent. **Partially functional.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `pledge_collateral(collateralId)`, `release_lien`, `pay_off_lien`, plus sale tools `sell_spot`, `sell_direct`, `sell_forage`, `sell_product`, `sell_machine`, `sell_structure`, `sell_land`, `settle_elevator`, `settle_specialty_contract`, `sell_fish`, `sell_bulk_lot`, `sell_perennial_fruit` | `finance-credit.ts:528-796`; `tools/registry/{markets,market-channels,machinery,structures,leases,logistics,markets-specialty,crop-animal-expansion,manure,perennial-blocks,machinery-auction}.ts` | SV |
| Registration / availability predicate | Credit tools M/A/E with no machine/labour prerequisite; sale tools carry their own gate predicates | `finance-credit.ts:528-534`; `registry.ts:498-517` | SV |
| Handler | `resolveCollateralValueCents` reads machine/structure/lot only; sale handlers call `lienSaleGuard(applications, lot.id)` where wired; blocked attempts in some outlets also write `collateral_sold_without_consent` | `lender.ts:472-494`; `markets.ts:117-119,490-497,620-627`; `machinery.ts:526-533`; `market-channels.ts:315-322`; `logistics.ts:969-976`; `leases.ts:373-380`; `manure.ts:50-54`; `crop-animal-expansion.ts:514-521`; `perennial-blocks.ts:536-538` | SV |
| Engine mutation | Pledging writes marker + funds key; no field/herd/machinery-hour writes; `sell_structure` removes a structure and posts cash/structures/other_income with no lien check; `settle_specialty_contract` consumes an inventory lot with no lien check | `finance-credit.ts:571-599`; `structures.ts:63-150`; `markets-specialty.ts:762-845` | SV |
| Scheduler / Night caller | No scheduler dependency; Night only settles pending pledges and covenant checks | `finance.ts:630-676`; `lending-night.ts:131-177` | SV |
| Persisted state + invariants | `collateral_value` keys rebuilt from live assets; structure/lot ids remain unique; no biology fields touched | `lender.ts:496-513`; `invariants.ts:806-809,902-905` | SV |
| Observation / alert | Pledge/release notices; blocked sales return `SALE_REQUIRES_LIEN_RELEASE` with enabling path via payoff/release | `finance-credit.ts:588-597,675-685`; `tool-codes.ts:344` | SV |
| Ledger / NAV settlement | Sale proceeds settle once at each wired outlet; NAV counts pledged assets unchanged (lien-agnostic scoring) | `scoring.ts:656-678`; `lender.ts:496-513` | SV/CA |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| No hidden machine/labour dependency | SV | `pledge_collateral` handler at `finance-credit.ts:534-612`; no capacity argument read |
| Pledging does not mutate crop inventory | SV | `lender.ts:472-513` writes only `programsState` |
| Lien gate at every sale outlet | **Fails** | `structures.ts:63-150` and `markets-specialty.ts:762-845` have no `lienSaleGuard` |
| Gate present at other outlets | SV | 12 guard call sites enumerated above |
| Perennial lot sale guarded | SV | `engine/perennial-blocks.ts:536-538` |
| Livestock sales need no lien gate | SV (safe) | `resolveCollateralValueCents` cannot pledge a herd (`lender.ts:472-494`) |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | Pledge/sale handlers execute |
| Effective | Partial | Gate enforced at most, not all, outlets (FL-06) |
| Observable/recoverable | Pass | Explicit rejection and enabling tools |
| Settled/durable | Pass | — |
| Repeatable/economical | Partial | Unguarded outlet can realise pledged value early |

Related findings: **FL-06**.
