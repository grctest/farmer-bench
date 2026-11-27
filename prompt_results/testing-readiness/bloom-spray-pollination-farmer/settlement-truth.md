# Settlement truth — bloom-spray pollination farmer

## Verdict

**Guarded.** Contract payable and lot payable are recomputed from breach, delivery and grade state; a forged premium cannot survive settlement.

## Design intent (lat.md)

- `lat.md/marketing-channels.md#Specialty contracts` (`:11-19`) says settlement clamps caller discounts and that acceptance is an AND gate of cleanout, isolation and tolerance — "a premium quote alone never pays a nonconforming lot".
- `lat.md/enterprise-economics.md#Chains and sale paths` (`:35-41`) says `[[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]]` makes the engine's graded market quote the authoritative payable price: the payable is the lower of booked value and quote, and caller-supplied prices cannot override it.
- `lat.md/livestock.md#Pollination booking-fee fallback` (`:59-63`) pins the booking kind and the invariant re-derivation.

## Source verification (source-verified)

- `src/farmbench/engine/bees.ts:1520-1565` — contract payable recomputes `coverage` from live `fulfilledColonies`, applies `feeFactor` only on the delivery branch, uses the 25% booking fallback otherwise, rejects unsafe integers, and stamps `status:'settled'`, `settlementKind`, `settlementCents`, `feeFactor`, `fulfilledColonies`, `beekeeperFeeDockShare`.
- `src/farmbench/engine/state/invariants-livestock.ts:575` — a settled contract's `settlementCents` must equal `feeCentsPerHive × colonies × share` (booking) or `fulfilled × feeFactor` (delivery); a forged settled amount fails the invariant hub.
- `src/farmbench/engine/market-sale-paths.ts:205` — `settledLotPriceCents` is used by sale handlers (`tools/registry/markets.ts:592`, `markets-tool-sell-spot.ts:522`, `markets-specialty.ts:1299`, `logistics.ts:1627`) and by `markets.ts:763`; caller price keys are ignored/echoed elsewhere.
- `src/farmbench/engine/scoring.ts` applies grade/honey buckets through `environmentalQualityBreakdown`, so a downgraded honey lot cannot retain an A premium in NAV.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** zero deliveries → booking payable capped at 25%; deliveries with a bloom breach → fee docked by `beekeeperFallout`; humid honey → lower grade and lower `settledLotPriceCents`. A caller-supplied `priceCents`/`grade` key is not read by the settlement helpers.
- **Rejection codes:** `RangeError` for unsafe settlement amounts; specialty-contract rejection codes for nonconforming lots; no silent overwrite of a settled payable.
- **Score effect:** cash and NAV follow the recomputed amounts; the premium cannot survive both the breach and the storage downgrade.

## Gap

No functional gap. The only caveat is the delivery-coupling noted in `bloom-breach.md`: the breach annotation is absent when zero colonies are delivered, but the booking cap still prevents a full premium.

## Fix direction (prose only)

None required. If the breach record is made delivery-independent (see `bloom-breach.md`), keep `settlementCents` on the booking branch unchanged so the 25% cap remains the authority.
