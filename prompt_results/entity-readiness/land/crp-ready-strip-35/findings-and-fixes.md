# crp_ready_strip_35 findings and fixes

All findings **source-verified**; no runtime probe.

## CR-01 (Medium) - Sale lot shows a rent-capitalisation engine quote beside the sale reserve

- **Where:** `src/farmbench/tools/registry/land-auctions.ts` (`engineReserveCentsPerAcre` computed for every lot; sale gate uses `definition.reserve_price_cents`); `src/farmbench/engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre`.
- **Why:** For `auction_crp_ready_sale` the gate is 180,000¢/ac (6,300,000/35), but the reported engine quote is 180,000 × 0.032 × 0.82 × cycle ≈ 8,922 at cycle 1. An agent can misread the strip's value by ~20×.
- **Fix:** For sale lots, report the sale reserve as the authoritative per-acre figure and suppress or label the rent-capitalisation quote (`engineQuoteCentsPerAcre` "rent-basis only").
- **Positive regression:** the sale lot shows one authoritative 180,000¢/ac reserve.
- **Negative regression:** rent lots keep the engine reserve.

## CR-02 (Low) - `crpEnrollmentEffects` is advisory in the tool response, not the settlement authority

- **Where:** `src/farmbench/tools/registry/leases.ts` (~2267); `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight`.
- **Why:** The response builds `enrollmentEffects`, but the Night payment recomputes acres, breach, unenrolment and clawback from state. The prompt's "read crpEnrollmentEffects has no production caller" is half-right: it has a response caller, not a settlement caller.
- **Fix:** Either consume the effects object in settlement or document it as display-only.

## CR-03 (Low) - Prompt caveat "CRP effects are read-only" is stale

- **Where:** `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight`; `src/farmbench/engine/finance-system.ts` (~189).
- **Why:** CRP now pays cash on the October sweep with a cap, breach withholding and unenrolment.
- **Fix:** Update the prompt/notes; no source change needed.

## CR-04 (Low) - Acquired fields do not carry `program_eligible`

- **Where:** `src/farmbench/tools/registry/leases.ts#buy_land`; `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel`; `src/farmbench/engine/programs.ts` (~278 reads the catalog parcel).
- **Why:** CRP still works because programs read the catalog, but field-side consumers see no features and status relies on the catalog fallback.
- **Fix:** Carry `parcelFeatures` on field creation (same fix as river-bottom RB-01).
- **Positive regression:** a bought strip's field record shows `program_eligible`.
- **Negative regression:** other parcels unchanged.

## CR-05 (Low) - Helper/constant drift

- **Where:** `src/farmbench/tools/registry/leases.ts` (~1861, ~2103, ~2117); `src/farmbench/tools/registry/observability.ts` (~622-630); `src/farmbench/engine/lease-engine.ts` (private alias constants).
- **Fix:** Update documentation to "advisory quote", cite `LEASE_AUCTION_PRICING`.
