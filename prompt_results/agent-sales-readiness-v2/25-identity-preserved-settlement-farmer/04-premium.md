# Stage 4 - Premium

Question: trace `ipPremiumCents` and `identityPreservedSettlementCents`; is the cap enforced in real cash?

## Evidence chain

- `src/farmbench/engine/specialty-contracts.ts#ipPremiumCents` (`specialty-contracts.ts:229-240`) = `round(quantityBu * premiumCentsPerBu)`, rejecting negative/non-finite inputs. Its only production caller is `identityPreservedSettlementCents` (`:358-377`).
- `identityPreservedSettlementCents` pays `round(quantityBu * commodityPriceCentsPerBu) + ipPremiumCents(...)` when `passedSpec`, else `round(quantityBu * failedLotPriceCents(...))`.
- Cap: `markets-specialty.ts:1363-1368` computes `ipPremiumCentsPerBu = min(MAX_IP_PREMIUM_CENTS_PER_BU, specialtyProgrammePremiumCentsPerBu(programmeId)) / (oilseedLbPerBu ?? 1)`; `MAX_IP_PREMIUM_CENTS_PER_BU` is 500 (`market-sale-paths.ts:715`).
- Cash: `ipSettlementCents` is the payable basis when `usesPersistedGates` (`markets-specialty.ts:1413-1417`) and is posted by `postSpecialtySettlement` (`:1611-1648`, `:1800-1822`).
- `passedSpec` comes only from persisted gates: `usesPersistedGates && gates?.allMet === true` (`:1237`).

## What works

The cap is enforced in the actual settlement expression, the premium is state-derived, and a conforming lot is paid `price × quantity + capped premium` in cash. A caller cannot set `ipPremiumCentsPerBu` or `passedSpec` (both echoed as ignored, `:1369-1382`).

## What is broken or missing

- **The premium is per lot unit with no unit guard outside flower programmes.** `quantityBu` is the raw `quantity` (`:1385`), and the only unit check is the florist/flower block (`:1098-1125`). `ware_potato`'s own comment says it is "applied per lot unit ... cents per cwt" (`specialty-contracts.ts:945-949`) and `premium_alfalfa` is "per-tonne" (`:981-984`) while `specialtyProgrammeUnit` reports `bu` for both (`:1061-1070`, echoed as `settlementUnit` at `markets-specialty.ts:1638`). A kg-denominated hay lot settling under `premium_alfalfa` would be paid the 500-cent capped premium per kg rather than per tonne - a 1000x unit error. Whether such a lot is reachable depends on the hay market quote; the code has no guard that would stop it.
- For oilseed lots the premium is divided by `oilseedLbPerBu` (`:1357-1368`) but the commodity price is not similarly normalized in the same expression; it relies on the lot's per-unit quote already being per pound, which is the intended convention but not asserted.
- The premium is added to `price` (the lower of lot value and market quote), so a high premium can be paid on a lot whose own value is much lower than the quote; the cap is the only ceiling.

## Agent impact

A conforming lot earns the premium as intended. An agent cannot know from the response which unit the premium was interpreted in, and a non-bushel lot can be mispriced by orders of magnitude.

## Fix

- Enforce `lot.unit === specialtyProgrammeUnit(programmeId)` (or convert explicitly) for every programme, not just flowers; fix `specialtyProgrammeUnit` to return `cwt` for `ware_potato` and `t` for `premium_alfalfa`.
- Assert the per-unit convention for oilseed lots, or convert both price and premium onto the same basis in one place.
- Echo `premiumUnit` and the effective (`capped`) `ipPremiumCentsPerBu` in the settlement response.
