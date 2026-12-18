# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV
or buyer standing, or is the mechanic cosmetic?

**Verdict: FAIL as an identity-preservation benchmark.** Value can land in cash and therefore in
NAV, but the value is not tied to identity conformance, nothing lands in receivables or buyer
standing, and one hidden dependency can make a conforming year unreachable.

## Season trace (what an agent would do, and where it breaks)

Day 1: `sign_specialty_contract {programmeId: 'ip_corn'}` -> OK; contract seam + scheduled
delivery. **Observation shows nothing.**

Day 1-120: `order_input seed-corn`. The seed lot is minted with `specialtyIdentity {approvedSkuId,
stewardshipAuditPassed}` and `seedLot {purity: 0.99, traitLicensed: true}`. Plant corn with
`contractId`; planting checks the seed SKU (`markets-specialty.ts` is not involved; the gate is
`registry-work-order-planting.ts#seedSkuGateMet`).

Day ~250: harvest. The harvested lot carries `programmeId`/`specialtyIdentity` only if the field
already had a programme (`crop-completion-harvest.ts` lines 1407-1417, `harvest.ts` lines 938-961);
in year one it usually does not, but a signed contract is enough for settlement.

Post-harvest: `record_isolation` (writes the caller's number), register/clean planter + combine in
`manage_sprayer`, prep bin if stored, `file_specialty_document` x4, `sample_lot`, then
`settle_specialty_contract`.

The settlement re-derives identity. It pays if every gate passes and posts cash. This is real
settlement, not a notice.

## Evidence that the loop is not identity-bound

- **Seed-1 probe:** no contract in the seam, lot identity only, `cleanoutEvidence: 'no_evidence'`,
  `gates.allMet: true`, `+48,500 c` cash, `contractId: null`.
- **Seed-1 probe:** after signing and sampling, `get_profit_levers` still does not list
  `sell_specialty_ip` or `specialty_sale`.
- **Seed-1 probe:** `get_observation` shows no credentials block and no specialty deadline on day 1
  for a day-240 delivery.
- **Pure probe:** `specialtyIdentityGates('ethanol_processor', {})` and
  `specialtyIdentityGates('fresh_pumpkin', {})` are `allMet: true`.

## The seed-lot dead end (high severity)

`markets-specialty.ts#seedChainForLot` resolves the seed lot with
`state.inventory.find((candidate) => candidate.id === seedLotId && candidate.seedLot !== undefined)`.
`src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder` removes a seed lot once its
quantity reaches zero (`.filter((lot) => lot.quantity > 1e-9)`, line 1527). The plant order stores
only `seedLotId` (`scheduler/work-orders.ts#WorkOrderEffectData`), not purity/approved SKU/refuge.
So an agent that buys exactly the seed it plants loses the approved-SKU, off-type, refuge and audit
evidence at planting; the later gates can then never pass for that field's lot, and re-buying seed
does not help because the plant order points at the old lot id.

## What lands where

| Channel | Lands? | Evidence |
|---|---|---|
| Cash | yes | `postSpecialtySettlement` posts `cash`/`crop_sales`; probe +48,500 c |
| NAV | indirectly via cash | `scoring.ts#computeNav` reads ledger cash |
| Receivables | **no** | no receivable posting in `markets-specialty.ts` |
| Buyer standing | **no** | no reputation/standing call in `markets-specialty.ts` |
| Contract state | yes | `settledLotIds` appended; scheduled delivery left behind |

## Other reachability findings

- **Florist programme is unpassable** (`variety_record` has no writer; see Stage 6).
- **Bin prep is a one-way dependency:** if the lot is stored in a structure, the bin must have been
  prepped this year before storage; prepping after storage is refused as non-empty.
- **Cleanout can be unsatisfiable** if a machine used on the field is no longer owned/registered.
- **The 60-day deadline horizon** hides a signed contract for roughly half the season.

## Fixes

1. Persist the seed identity evidence (approved SKU, purity, refuge, audit) on the plant order or
   the harvested lot so it survives seed consumption.
2. Bind the premium to a signed contract and to programme/crop/unit identity.
3. Add an IP status observation and a read-only gate preview.
4. Add buyer-standing and delivery-window consequences, or remove them from the programme text.
5. Stamp flower variety at harvest so the florist contract can settle.
6. Publish a committed fixed-seed IP reference run (sign -> plant -> harvest -> document -> sample
   -> settle) as validity evidence; none exists today for this narrower tree.
