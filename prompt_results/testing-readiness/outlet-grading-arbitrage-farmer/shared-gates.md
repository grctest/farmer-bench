# Shared gates: grade table, redirect and holds

Information path: one canonical table, one pure redirect, and one hold gate
must back every outlet.

Docs: `lat.md/marketing-channels.md#Unit-aware crop sale routing`,
`lat.md/compliance-trade.md#Food safety`,
`lat.md/scoring.md#NAV and outcomes`.

## Grade authority

- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` is the single
  table; `#CANONICAL_GRADE_DISCOUNTS` is the same object reference
  (`grade-discounts.ts:82-83`), and `market-sale-paths.ts:368-369` and
  `elevator.ts:327` forward that binding rather than restating it.
- `#worstGrade` (`:91-105`) resolves the worst of several grade sources, so a
  lot cannot keep a premium label when another quality source says otherwise.
- `market-sale-paths.ts#qualityAdjustedPriceCents` (`:398-406`) and
  `#GRADE_MULTIPLIERS` (`:725-733`) are derived from the same table, so a
  product sale and a grain sale cannot disagree on a grade's haircut.
- Direct readers of the table elsewhere (e.g. `crop-quality.ts:894`,
  `crop-zones.ts:1369`) import the canonical module - no second table was
  found.

## Redirect purity

- `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`
  (`:22-56`) only filters `state.inventory`, resolves the named lot and returns
  a `CropSaleRedirect`; it has no ledger, inventory or clock write. A
  `NO_SUCH_LOT` names the requested lot and suggests `sell_spot`/`sell_direct`;
  with no lots it still returns `OK` with a spot/direct suggestion.
- Root-aware routing comes from
  `application-constraints.ts#rootAwareSaleRedirect`, which returns
  `['sell_spot']` only for root-weight lots and `null` otherwise, so a root
  lot is never sent to the elevator by the redirect.

## Hold authority

- `food-safety.ts#lotConsumptionBlock` (`:858-...`) = grade/hold/quarantine
  block (`:553-600`) + traceability + residue draw; `#sharedOutletLotBlock`
  adds the bushel-only gate for insurance/salvage/collateral and is the common
  gate for donation, neighbour sale, feed diversion, custom slaughter, salvage,
  insurance and collateral.
- Coverage is uneven at the cash outlets: `sell_spot` and `sell_direct` call it,
  `settle_elevator` and specialty settlement do not (F-35-2). The holes are
  unreachable for today's held lots only because holds live on non-bushel
  products.

Runtime: not re-probed.
