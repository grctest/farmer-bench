# Stage 2 - Contracting

## Intended behavior

An agent signs a specialty/IP programme carrying premium terms, obligations and required documents; files each required paperwork row; chooses a delivery slot; and can price custom work. `lat.md/marketing-channels#Specialty contracts` says specialty contracts pay premiums but require cleanout, isolation and tolerance compliance; `lat.md/compliance-trade#Specialty contracts and identity preservation` describes the downgrades and licence fines; `lat.md/machinery-labor#Contractor capacity` and `#Inputs and upkeep` describe custom work and input pricing.

## What works now (all probe-verified on seed 1)

- `sign_specialty_contract` exists and writes a real `SignedSpecialtyContract` onto the `signedSpecialtyContracts` extended seam with programme id, status, signed day, delivery slot, price basis, documents and settled-lot ids (`src/farmbench/tools/registry/markets-specialty.ts:45-90`, `:285-345`). Probe P1 returned `SPEC-0-1-malting_barley-1` with the full terms. Unknown programmes return `UNKNOWN_PROGRAMME` with `enablingTool:'get_specialty_terms'`; the record set is capped at 12 (`MAX_SIGNED_SPECIALTY_CONTRACTS`, `:69`). **This closes v2 F-06's signing half.**
- `file_specialty_document` files each required document against the signed contract, validates the document against `SPECIALTY_PROGRAMME_TERMS.documents`, is idempotent, and returns the remaining rows (`src/farmbench/tools/registry/markets-specialty.ts:349-410`). Probe P1 filed all five malting rows. **This closes v2 F-06's paperwork half.**
- Settlement enforces the filed-document set: a `contractId` whose contract is missing a required document returns `MISSING_DOCUMENT` with `enablingTool:'file_specialty_document'` (`src/farmbench/tools/registry/markets-specialty.ts:659-675`), and a lot cannot settle twice against one contract (`ALREADY_SETTLED`, `:676-682`).
- `sign_marketing_contract` still signs a real generic forward. With `buyer:'spot_elevator', crop:'barley'`, probe P5c returned `FWD-0-1-0001` at 470c/bu (450c spot x 1.045), status open, with a delivery day/slot. It requires a catalog buyer that offers the crop and a morning/afternoon slot (`src/farmbench/tools/registry/markets.ts:795-864`).
- `get_contractor_rate` and `get_contractor_market` work as described in stage 1.

## What is broken or missing now

- NEW N-03 (Medium): the signed contract record has no delivery day, tolerance percentage, refuge percentage, cleanout-hours requirement, isolation distance, or premium rate per bushel (`SignedSpecialtyContract`, `src/farmbench/tools/registry/markets-specialty.ts:45-56`). Those values live only as obligation text in `SPECIALTY_PROGRAMME_TERMS` and as engine constants (`OFF_TYPE_TOLERANCE_PCT`, `REFUGE_REQUIRED_PCT`, `IP_ISOLATION_REQUIRED_M`, `src/farmbench/engine/specialty-contracts.ts:117-127,224`). `deliverySlot` is stored as an arbitrary string with no validation (unlike `sign_marketing_contract`, which restricts it to morning/afternoon). The contract therefore exists as a paperwork/identity binding, not as a fully quantified price-and-date instrument.
- The specialty contract's delivery slot does not create a scheduled delivery item at signing. A real dated delivery item with `kind:'delivery'` appears only when `settle_specialty_contract` is called with `reserveSlot:true` (`src/farmbench/tools/registry/markets-specialty.ts:585-606, 999-1043`). Consequently there is no contract deadline in observation until that point (see stage 1 N-03).

## Exact fixes

1. Extend `SignedSpecialtyContract` (`src/farmbench/tools/registry/markets-specialty.ts:45-56`) with `deliveryDay`, `deliveryYearIndex`, `tolerancePct`, `refugePct`, `cleanoutHoursRequired`, `isolationRequiredM`, and `premiumCentsPerBu`, populated from `SPECIALTY_PROGRAMME_TERMS` and validated caller input at `sign_specialty_contract` (`:285-345`). Validate `deliverySlot` against the programme's supported slots.
2. On signing, create a `kind:'delivery'` scheduled item for the contract delivery day (mirroring `reserveProcessorSlot` at `:999-1043`) so `applyDeliveryWindowMisses` and observation see it; consume it on settlement. This makes N-03 fully actionable and links the specialty deadline to the existing delivery-window penalty.

## v2 status

v2 F-06 ("No specialty contract can be signed") is **FIXED** and probe-verified. v2 F-14 (delivery-window misses never touch specialty slots) is **FIXED** at settlement (see stage 6); the remaining gap is only that signing itself does not schedule a delivery.
