# Stage 2 - Order placement

Does `place_limit_order` merely record intent and return a notice, with no
cash?

**Verdict: Correct at placement (no cash), but the id and due year are defective.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Item | `{id, dueDay, kind:'limit_order', amountCents: priceCents, productId?, quantity?, inventoryLotId?}` | `src/farmbench/tools/registry/markets.ts:397-407` |
| Result | `status: 'resting'`, `fillSimulated: false`, `fillsAt: 'night_close'`, `cashEffectCents: 0` | `src/farmbench/tools/registry/markets.ts:411-417` |
| Id | `SCHED-<scheduled.length + 1>` | `src/farmbench/tools/registry/markets.ts:398` |
| Due year | **not written**; `dueYearIndex` is optional | `src/farmbench/engine/state/record-state.ts:63-68` |
| Due read | `item.dueYearIndex ?? clock.yearIndex` | `src/farmbench/engine/market-system.ts:1743-1746` |
| Removal | scheduled filtered by id on fill/expiry | `src/farmbench/engine/market-system.ts:1775`, `:1828-1833` |
| Unit gates | flower crop/lot refused at placement | `src/farmbench/tools/registry/markets.ts:384-396` |

## Trace

Placing an order moves no cash - that is accurate, since a resting order is not a sale. The order stores the caller's `priceCents` only as the crossing threshold (`amountCents`), and the fill will price at the engine quote.

Two lifecycle defects:

1. `dueDay` is stored without `dueYearIndex`. At settlement the current year is assumed, so an order placed on day 360 with `expiresDay: 5` is already "due" and expires at the next Night instead of surviving into the next year. An `expiresDay` behind today expires immediately.
2. The id is derived from the current array length. After one order fills or expires and is removed, the next placement reuses a live id; settlement removes by id, so a duplicate can remove or fill the wrong order (LO-2).

## What works

- Placement is honest about its zero cash effect and Night-only fills.
- Unit gates run before parking.

## What is broken

- Due-year omission (LO-1).
- Id collision (LO-2).

## Fix

Persist `dueYearIndex` at placement (rolling to next year when `expiresDay` is
behind today), and mint ids from a monotonic counter or the existing
collision-checked helper.

## Evidence class

source-verified.
