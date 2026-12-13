# Stage 6 - Recovery and year boundary

A refused stage leaves no stranded cash, lot or nutrient credit, and the chain
is meant to repeat once in a second year without double counting.

## Evidence matrix

| Concern | Behaviour | Evidence |
|---|---|---|
| Build refusal | handler returns the original `state` | source-verified `diversification.ts:333-344` |
| Settlement refusal | handler returns the original `state` | source-verified `diversification.ts:359-361` |
| Apply refusal | handler returns the original `state` | source-verified `diversification.ts:398-418` |
| Immutability | every success returns a new object; the ledger is append-only | source-verified `diversified-enterprises.ts:1170-1210`, `:1305-1339`, `:1600-1624` |
| Year idempotency | `lastSettledYearIndex` on the current digester plus the once key | source-verified `diversified-enterprises.ts:1227-1232`, `:1336` |
| Once key scope | includes the asset lifecycle (`id:installedYear-installedDay:capital`) and the year | source-verified `diversified-enterprises.ts:448-450`, `:473-478` |
| Lot id per year | `DIGESTATE-<digesterId>-<yearIndex>` | source-verified `diversified-enterprises.ts:1302` |
| Asset id reuse | `nextDiversifiedAssetId` reuses `<prefix>-<year>-1` once the list is empty | source-verified `diversified-enterprises.ts:486-499` |
| Retirement | public `retire_enterprise` (target `digester`) removes the digester and structure, pays proceeds, discharges the payable | source-verified `diversification.ts:642-727`, `diversified-enterprises.ts:1369-1509` |
| Apply idempotency | `lastDigestateYearIndex` / `lastDigestateDay` per field (same day only) | source-verified `diversified-enterprises.ts:1531-1545`, `:1596-1597` |
| Invariants | `assertDiversifiedState` bounds digester ids, dates, capital, revenue, liability | source-verified `src/farmbench/engine/state/invariants-extra.ts:245-330` |
| Lot id uniqueness invariant | none - inventory ids are not checked for duplicates | source-verified `src/farmbench/engine/state/invariants.ts` (no lot-id set; food-safety checks are per lot, `:380-430`) |
| Consumption by id | `consumeInventoryQuantity` filters or maps **every** lot with the given id | source-verified `src/farmbench/engine/storage-logistics.ts:885-931` |

## Trace

Ordinary failures short-circuit before mutation: a refused build posts no
capital, a refused settlement posts no cash, a refused application consumes no
lot. Across a plain year boundary `lastSettledYearIndex` differs from the new
`yearIndex`, so settlement is allowed again and mints a new year-suffixed lot;
an older unconsumed lot is consumed first by `applyDigestate`
(`:1546-1555`). For one continuous digester no path re-credits the same year.

The lifecycle is **not** continuous, though: `retire_enterprise` empties
`digesters` (`diversified-enterprises.ts:1476-1497`), `build_digester` then
reuses the id `DIGESTER-<year>-1` with a new `installedDay` (`:1126`,
`:486-499`), and the once key - which includes `installedDay` (`:448-450`,
`:473-478`) - no longer matches. A second `settle_biogas_revenue` in the same
`yearIndex` succeeds and appends a second lot with the same id
`DIGESTATE-DIGESTER-<year>-1-<yearIndex>` (`:1302`). `consumeInventoryQuantity`
then reduces (partial apply) or deletes (full apply) both lots
(`storage-logistics.ts:885-931`), while the field receives nutrients for one
application only.

## Gates

- Guard failure safety: **pass** - refusals are non-destructive.
- Second-year repeat (no retirement): **pass** (source-derived).
- Second-year repeat after retire + rebuild: **fail** - a second settlement is
  possible inside one year, and the digestate lot id is duplicated (F1).
- 365-day terminal state: **not verified** - no runtime probe; the phase clock
  and Night systems are outside this seam's static evidence. The 365-day
  horizon only reaches `yearIndex` 0, so a genuine second-year settlement is
  beyond the horizon while the retire + rebuild repeat happens inside it.
- Invariant survival: **pass at the boundary check** - the duplicate id is not
  a modelled invariant, so it survives checks silently rather than failing
  closed.
