# Stage 3 — Capital timing

Persona action: time purchases to the election; verify asset identity, cost and tax
basis persist once; verify a rejected purchase leaves no basis or ledger residue.

## Evidence matrix

| Gate | Tool / action | Schema (provider) | Availability | Handler | Engine mutation | Night caller | Persisted truth | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `buy_machine` (machinery / `buy`, `M/A/E`, order 45) | catalog machine args | phase `M/A/E`; cash check | `machinery.ts` | `buyMachine` (`equipment-acquisition.ts`) posts `Equipment purchase <equipment.id>` with `equipment` debit / cash-or-loan credit | `postTaxDepreciationNight` (Night) | `machinery.machines[].machineId`, `ledger`, `funds['tax_basis:<machineId>']` | purchase receipt includes `machineId`/`equipmentId` | `equipment` + cash | `buyMachine`; `recordPurchaseBasis` (`tax.ts:55`) | source-verified |
| Exposed | `sell_machine` (machinery / `sell`, `M/A/E`, order 45) | machine selector | phase `M/A/E`; machine exists & off-farm | `machinery.ts` | posts `Equipment sale <equipmentId ?? machineId>`: cash debit, `equipment` credit (book value), `other_income` credit (gain) or `equipment_disposal_loss` debit | `applyPendingAssetSaleGains` (Night) | `ledger`, `asset_sale_tax:<postingId>` marker | `BASIS_MISSING` notice if no basis | cash + equipment | `sell_machine`; `applyPendingAssetSaleGains` (`tax.ts:1359`) | source-verified |
| Exposed | `sell_structure` (machinery / `sell_structure`, `M/A/E`) | structure selector | phase `M/A/E`; structure exists | `structures.ts` | posts `Structure sale <structureId>`: cash debit, `structures` credit (booked cost), `other_income` gain or `losses` debit | `applyPendingAssetSaleGains` | `asset_sale_tax:<postingId>` marker | `BASIS_MISSING` notice | cash + structures | `sell_structure`; `applyPendingAssetSaleGains` | source-verified |
| Exposed | `build_structure` (structures, `M/A/E`) | structure build args | phase/cash | `structures.ts` | posts `Build structure <id>` / `Build grain bin <id>` (no `Structure purchase ` memo) | none for basis | structure state only | none | `structures` + cash | `build_structure`; `recordPurchaseBasesFromLedger` (`tax.ts:541`) | source-verified |
| Exposed | `buy_land` (leases / `buy_land`, `M/A/E`) | parcel/quote args | phase/cash/down-payment | `leases.ts:1059` | posts `Buy land <parcelId>` (`land` debit / cash + mortgage credit); `recordPurchaseBasis(landBasisKey(parcelId), totalCents)` | `applyPendingLandSaleGains` | `funds['tax_basis:land_basis:<id>']` | receipt `totalCents` | `land` + cash/mortgage | `buy_land`; `recordPurchaseBasis` | source-verified |
| Exposed | `sell_land` (leases / `sell_land`, `M/A/E`) | parcel selector | phase | `leases.ts:1337` | posts `Sell land <id> (gain <g>c)` (`cash`/`prof_fees`/`rent`/`term_loan` debit, `land`/`other_income` credit) | `applyPendingLandSaleGains` -> `postLandSaleGain` | `land_sale_tax:<postingId>`, `funds['capital_gains']` | `CAPITAL_GAIN_RECORDED` notice | `other_income` -> `capital_gains` | `sell_land`; `postLandSaleGain` (`tax.ts:1078`) | source-verified |
| Exposed | `order_input` (inputs / `order_input`, `M/A/E`, order 51) | `inputActionSchema('order_input')` | phase, stock, supplier standing, cash | `inputs.ts:158` -> `placeInputOrder` | posts `Order input <product>`: `prepaid_expenses` debit / cash credit; scheduled delivery | input delivery settle (separate) | `scheduled` item, `prepaid_expenses` | order receipt | `prepaid_expenses` asset | `placeInputOrder` (`input-market.ts:595`) | source-verified |
| Reachable | all six | — | no hidden state; `buy_machine`/`buy_land` require cash (or financing), `set_tax_election` requires recorded basis | — | — | — | — | rejections named (`INSUFFICIENT_FUNDS`, `NO_BASIS`, …) | — | — | source-verified |
| Executed | `buy_machine`, `buy_land` | — | — | — | basis persisted **once** under `tax_basis:<machineId>` / `tax_basis:land_basis:<parcelId>`; rejected purchase returns original `state` (no ledger/basis residue) | — | yes | — | — | `recordPurchaseBasis` idempotent on equal value | source-verified |
| Effective | machine/structure disposal tax parity | — | — | — | **FAILS**: `sell_machine` memo uses `machine.equipmentId ?? machineId`; basis is stored under `tax_basis:<machineId>`. `applyPendingAssetSaleGains` looks up `tax_basis:<equipmentId>` → `0` → `BASIS_MISSING`, gain stays ordinary. `sell_structure` looks up `tax_basis:<structureId>`, but `build_structure` never records basis (no `Structure purchase ` memo) → `BASIS_MISSING`. Only land disposals actually reclassify | — | marker is still written so it is not retried | `BASIS_MISSING` notice | — | `applyPendingAssetSaleGains`, `recordPurchaseBasesFromLedger` | source-verified |
| Effective | land capital gain | — | — | — | works only when held ≥365 days (`LONG_TERM_CAPITAL_GAIN_HOLDING_DAYS`); a same-season parcel flip stays ordinary income by design | — | — | `CAPITAL_GAIN_RECORDED` | `capital_gains` account (in `CHART_OF_ACCOUNTS`, `ledger.ts:90`) | `postLandSaleGain` | source-verified |
| Observable | basis visibility | — | — | — | `get_tax_forms` shows `election.eligibleSpendCents` (aggregate basis) but no per-asset basis listing | — | — | `BASIS_MISSING` notice points at nothing (no enabling tool) | — | — | source-verified |
| Settled/durable | basis survives tick/year | — | — | — | `funds` survive; **not consumed** (TAX-AF-01) | — | yes | — | — | `recordedPurchaseBasisCents` | source-verified |
| Repeatable | second purchase | — | — | — | new asset id adds a new `tax_basis:` entry, so basis is added but never retired | — | — | — | — | — | source-verified |

## Trace notes

1. `buy_machine` calls `recordPurchaseBasis(state, machine.machineId, costCents)`
   in `equipment-acquisition.ts` after a successful purchase; `sell_machine` emits
   `Equipment sale ${machine.equipmentId ?? machineId}`. Because the sale memo
   embeds the **catalog** id while the basis is keyed by the **instance** id,
   `applyPendingAssetSaleGains` (`tax.ts:1359`) finds `basisCents = 0`, writes a
   `BASIS_MISSING` notice and marks the posting processed. Net effect: a
   catalog-purchased machine (`equipmentId` set, which is the normal `buy_machine`
   path) is taxed as ordinary income on disposal, never capital gain.
2. `build_structure` never emits a `Structure purchase ` memo, and
   `recordPurchaseBasesFromLedger` (`tax.ts:541`) only reads that prefix (or
   `Equipment purchase `); so structure basis is never recorded on either path.
   `recordPurchaseBasesFromLedger`'s structure branch is dead code (TAX-AF-10).
3. `buy_land` records the total cost (price + closing costs) keyed by
   `tax_basis:land_basis:<parcelId>`; the sale memo `Sell land <parcelId> (gain …)`
   matches that key in `postLandSaleGain`. The held-long-term gate uses the
   `Buy land ` memo tick, so a parcel bought and sold in the same crop year stays
   ordinary income (capital gain 0) and the `land_sale_tax:` marker still records it.
4. `order_input` posts `prepaid_expenses` (an asset), not the tax
   `prepaidInputCapCents` deduction. The tax "prepaid-input cap" in
   `taxElectionState` is `prepaidInputCapCents(ordinaryIncome)` = 50 % of ordinary
   income, with no link to `prepaid_expenses` at all (TAX-AF-11) — so ordering inputs
   never changes the deduction.
5. `postTaxDepreciationNight` (Night) computes `depreciationCents` from the acquired
   `election`, caps it at the `equipment` ledger balance, and posts
   `losses`/`equipment`; it returns early when `amountCents <= 0` (no marker, evaluated
   every Night). It never posts the §179 expensing deduction to the ledger — the
   expense exists only in the return math.
6. Rejected purchases (`INSUFFICIENT_FUNDS`, `UNKNOWN_ID`, quote failure) return the
   original state; no basis or ledger residue was found on those paths.

## Stage verdict

**Partially functional.** Purchase basis recording and land gain treatment are
consistent and reject cleanly. Equipment and structure disposals cannot reach the
capital-gain path, and the §179 basis is never consumed across years.

## Post-remediation status (2026-12-31)

TAX-AF-01 (year-scoped basis), TAX-AF-04 (machine sale memo uses persisted id; basis
retired after Night classification; alias-aware holding period), TAX-AF-10 (structures
record basis on build; build memo prefixes handled by `recordPurchaseBasesFromLedger`)
and TAX-AF-11 are implemented and verified. Stage verdict now:
**Fully functional (technical)**.
