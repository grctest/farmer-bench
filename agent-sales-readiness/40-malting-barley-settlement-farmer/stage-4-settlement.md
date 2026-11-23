# Stage 4 — Settlement

The core settlement question answers positively: in spec the agent is paid the contract price, out of spec the feed price, and both outcomes consume real inventory and post balanced cash. The defect is at the pricing boundary: the malting branch accepts a caller-supplied `discountCents` as a subtractive term with no clamp, so an out-of-spec lot can be paid above (or down to zero below) the engine feed quote. That is a caller-controlled price term in a path the docs describe as engine-marked.

## What works

- `maltingBarleySettlementCents` uses `specsMet` to choose between `contractPriceCents` and `max(0, feedPriceCents - discountCents)` (`src/farmbench/engine/specialty-contracts.ts:312-333`); the agent's premium and discount are genuinely different cash amounts.
- `settle_specialty_contract` is registered in the markets domain at phase `M/A/E` (`src/farmbench/tools/registry/markets-specialty.ts:527-536`), caps `quantity` at the lot (`:625-640`), rejects unknown/empty lots, and consumes the sold quantity with `consumeInventoryQuantity` (`:917-925`; helper at `src/farmbench/engine/storage-logistics.ts:348-379`). [[lat.md/tool-domains#Work-order tools]]
- `postSpecialtySettlement` posts a balanced `cash` debit / `crop_sales` credit and recomputes `finance.cashCents` from the ledger (`markets-specialty.ts:1051-1086`); `scoreFarmRun` reads that field into NAV (`src/farmbench/engine/scoring.ts:372`). [[lat.md/finance#Ledger]]
- Caller price marks are rejected: `priceCentsPerUnit` is added to `ignoredArgs` (`markets-specialty.ts:735-779`), `feedPriceCentsPerBu`/`maltingPriceCentsPerBu` are ignored (`:891-904`), IP premiums are capped (`:785-797`), and `tests/unit/tools/economic-integrity.test.ts:188-214` proves an absurd 1,000,000,000¢ mark settles identically to no mark. [[lat.md/enterprise-economics#Chains and sale paths]]
- Contract binding is real: a signed contract with required documents, `settledLotIds` and delivery slot is checked (`:641-683`) and written back after settlement (`:1146-1167`). [[lat.md/marketing-channels#Specialty contracts]]

## What is broken or missing for an AI agent

- **F-03 — unclamped caller `discountCents`.** The malting feed branch passes `discountCents: numberArg(input, 'discountCents', 0)` (`markets-specialty.ts:914`). `numberArg` accepts any finite number (`src/farmbench/tools/registry-types.ts:291-298`), and `discountCents` is in the published fallback schema (`input-schema-fallbacks.json:1`, `/tools/settle_specialty_contract`). A negative value makes `maltingBarleySettlementCents` pay `quantity * (feedPrice + |discount|)`; a large positive value zeroes it. Neither is reported in `ignoredArgs`. The IP branch also uses `numberArg(input,'discountCents',0)` as a subtractor (`markets-specialty.ts:780-784,817-820`), widening the seam.
- The feed base itself is engine-derived (`price - 40`, floored at 1 at `:905-908`), but because the `grade` reported in the response is recomputed from `specsMet` (`:933`) rather than the harvested lot, the agent cannot audit which grade the engine actually priced.
- Receivables are untouched by this path. `sellSpotLot` can post to `receivables` (`src/farmbench/engine/markets.ts:386`), but `postSpecialtySettlement` always posts cash, so a buyer-credit sale is not representable for a malting contract.

## How to fix

- Clamp `discountCents` to a published engine band (or ignore it entirely and derive it from the lot/contract), add the clamped/ignored value to `ignoredArgs`, and add a regression test that a `-1_000_000` discount cannot raise cash above the engine feed price.
- Echo the harvested lot grade alongside the claim-derived grade in settlement data so the price basis is auditable.
- If forward-settled malting is in scope, route specialty settlement through the receivables/collections seam with an explicit `settlementAccount` argument bounded to the signed contract.

## Evidence

Source-verified: `specialty-contracts.ts:312-333`; `markets-specialty.ts:527-536,625-640,641-683,735-779,780-820,891-947,1051-1086,1146-1167`; `registry-types.ts:291-298`; `storage-logistics.ts:348-379`; `scoring.ts:372`; `markets.ts:386`; `input-schema-fallbacks.json:1`; `tests/unit/tools/economic-integrity.test.ts:188-214`. No in-spec/out-of-spec seed-1 cash-delta probe was available.
