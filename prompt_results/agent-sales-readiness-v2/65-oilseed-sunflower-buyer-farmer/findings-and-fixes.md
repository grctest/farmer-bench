# Findings and fixes

Severity-ranked for the oilseed-pound vs ornamental-bunch lens. Each finding cites a
file/symbol pair with its caller chain or a committed artifact. No fixed-seed dispatcher
probe was run (operator compute constraint); that is recorded under F-65-05.

## F-65-01 (High) — the sales observation is pruned to `undefined`

**Where:** `src/farmbench/engine/observe-views-slices.ts:48` (`SALES_SLICE_CHAR_BUDGET = 900`),
`:51-69` (prune order; `saleableLots` seventh), `:85-92` (`boundSalesSlices`), called from
`observe-views.ts#buildSalesObservationSlices`.

**Impact:** the agent cannot see the lb quote, saleable sunflower lots or oil-buyer terms
before selling.

**Fix:** reserve a minimum budget for `saleableLots`, or split the projection per domain.

## F-65-02 (High) — the committed persona lens is a corn proxy

**Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1601-1608` (lens 65),
`:718-743` (`marketLens` stocks a corn lot and prices corn);
`docs/reference/scripted-year-baseline.json:1490-1496` (`deltaCents: 13948`, seed 3,
`pass: true`).

**Impact:** no sunflower, pound-unit or oil-buyer behaviour is exercised; the lens cannot
detect a unit regression.

**Fix:** replace with a scripted sunflower sale through `oil_crush` plus a bunch-channel
rejection assertion (see stage 8).

## F-65-03 (Medium) — elevator channels advertise sunflower but haul is bushel-only

**Where:** `src/farmbench/catalog/data/markets/markets.json` (`spot_elevator`,
`coop_contract` list `sunflower`) versus
`src/farmbench/tools/registry/logistics.ts:970` (`lot.unit !== 'bu'` refusal);
`lat.md/marketing-channels.md#Unit-aware crop sale routing` warns that the elevator reads
per-bushel line items.

**Impact:** an agent following the channel list books a load it cannot deliver, and the
elevator settlement would misprice pounds if reached.

**Fix:** drop `sunflower` from bushel-only channel rows or make the haul/settle paths
honour the per-crop unit.

## F-65-04 (Medium) — the oil buyer shares the elevator's buyer contact

**Where:** `src/farmbench/catalog/data/markets/markets.json` (`oil_crush` uses
`buyer_contact_id: "elevator-staff"`, as do the elevator and florist rows).

**Impact:** no distinct oil-manufacturer standing or reputation exists; the same
counterparty authority prices every outlet, so buyer-standing effects for the oil channel
cannot be isolated.

**Fix:** give `oil_crush` its own buyer contact and reputation key.

## F-65-05 (Low) — no fixed-seed season evidence for this lens

**Where:** committed artifacts above; tick cost is seconds per phase, so a year is hours,
which the operator forbade.

**Impact:** all season-level claims are source-verified, not runtime-probed.

**Fix:** add the short scripted scenario described in stage 8.

## F-65-06 (Low) — ornamental grades silently fall back on grain lots

**Where:** `src/farmbench/engine/drying.ts#effectiveGradeForLot` (persisted grade passes
through), `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (unknown grade
→ `DEFAULT_GRADE_DISCOUNT`).

**Impact:** a wrong-family grade is priced at 5% instead of being refused, a silent
fallback rather than a hard rejection.

**Fix:** validate grade family against product family at lot creation and refuse with a
named code.

## F-65-07 (Low) — a forged `unit` is not echoed as ignored

**Where:** `src/farmbench/engine/markets.ts:221-236` (`IGNORED_SALE_PRICE_ARGS` has no
`unit` key); lot-unit precision is enforced in `sellSpotLot` instead.

**Impact:** the rejection is real but invisible in the response, so an agent cannot tell
whether its forged unit was ignored or honoured.

**Fix:** echo `unit` in `ignoredArgs` when the persisted lot unit wins.

## F-65-08 (Low) — no catalog cross-check between channel units and crop quote units

**Where:** bundle assembly (`src/farmbench/catalog/loader.ts#buildCatalogBundle`) versus
`markets.json#unit_by_crop` and `markets.ts#MARKET_PRICE_UNITS`.

**Impact:** a contradictory channel/crop unit pair loads without error and only fails at
sale time.

**Fix:** assert `unit_by_crop[crop] === marketPriceUnit(crop)` at bundle assembly, and
that bushel-only destinations only list `bu` crops.

## Passes worth recording

- lb basis is one catalog authority from harvest through dockage, storage and sale
  (stage 2).
- Bunch and pound products are separated by crop id and channel scope (stage 4).
- Caller price aliases are ignored and echoed (stage 6).
- The `oil_crush` channel is a real, reachable, lb-denominated direct outlet (stage 3).
