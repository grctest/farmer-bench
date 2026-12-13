# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence chain

- Cash: settlement posts directly to `cash`/`crop_sales` (`markets-specialty.ts:1800-1822`); the premium is inside the posted payable (`:1384-1389`, `:1413-1417`).
- Receivables: none on the specialty path. Processor slot reservations schedule a `delivery` intent with no amount (`:1671-1709`).
- NAV: inventory is consumed (`consumeInventoryQuantity`, `:1565-1569`, `:1614-1618`) and the sale gain/loss is the difference between cash and the lot's book value in the ledger, so the IP premium raises NAV through cash.
- Buyer standing: `sign_specialty_contract` and settlement do not move reputation in the specialty engine; standing changes come from other sale paths (`reputation.ts`). The certification premium path can also multiply the payable (`postSpecialtySettlement:1760-1792`), which is a separate program.
- Evidence surfaces: `credentials.identityPreserved` (`observe-views.ts:1218-1233`), `sample_lot` gate response (`markets-specialty.ts:681-690`), settlement response data (`:1623-1647`).

## What works

The premium lands in cash and the lot leaves inventory; a failed gate lands zero. The mechanic is not cosmetic.

## What is broken or missing

- No runtime probe was executed in this batch, so no fixed-seed dollar figures are claimed. Source-level, the IP premium is a single additive term on the posted payable.
- There is no gate-level evidence line in the observation or a report; the only durable record of a sample is the persisted identity plus the tool response, and the settlement summary has no `identityGates` line for the non-malting branch (it does for malting, `:1588`).
- `withLotIdentity` at settlement writes only `programmeId` and `approvedSkuId` (`:1240-1249`), so a later reader cannot reconstruct the gate evidence that justified the premium.

## Agent impact

The agent can verify cash per ticket but cannot audit after the fact which gates were met for a settled lot.

## Fix

- Persist the settled gate snapshot (`identityGates`, `ipPremiumCentsPerBu`, `ipSettlementCents`, `settlementCents`) on the lot or in a bounded settlement log.
- Add `identityGates` to every settlement response, not only the malting branch.
- Project the last settlement's gate snapshot into `credentials.identityPreserved`.
