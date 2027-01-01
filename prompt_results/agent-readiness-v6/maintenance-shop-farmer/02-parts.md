# Stage 2 — Parts (catalog, order, lead time, stock gating)

Persona question: can the agent order the right part in the right quantity, see the
price and ETA, and have the part actually arrive after its lead time?

## Post-remediation status (2026-12-31)

**Stage verdict: Fully functional.** Repeat and concurrent orders keep delivered
stock on hand and wait a fresh lead time for the new batch (MSH-01); `orderParts`
rejects fractional quantities with `VALIDATION_ERROR` (MSH-33); and `manage_shop`
advertises `partId`/`quantity` in its closed schema (MSH-13). Verified by targeted
tests.

### Pre-remediation audit snapshot (2026-12-29)

**Original stage verdict (superseded): Not functional as advertised.** The catalog, cost, integer-ish
quantity, cash check, record cap and year-boundary arithmetic are correct, but the
lead-time stamp is written once and never advanced on a repeat/concurrent order
(MSH-01), and the quantity argument is invisible in the provider schema (MSH-13).

## Tool / schema

| Element | Exact source | Evidence |
|---|---|---|
| Tool | `manage_shop` action `order` — `tools/registry/shop.ts#shopToolEntries` | source-verified |
| Handler read | `partId = stringArgAny(input,'partId','part_id')`; `quantity = numberArg(input,'quantity',1)` | source-verified |
| Provider schema | generated; `partId`/`part_id`/`quantity` are **not** in the advertised property set (MSH-13) | source-verified |
| Validation | domain-wide `validationInputSchema` accepts `partId`/`part_id`/`quantity` | source-verified |
| Catalog | `engine/shop.ts#SHOP_PARTS`: `oil_filter` 2500c/2d, `drive_belt` 4000c/3d, `hydraulic_hose` 3200c/2d, `bearing` 5500c/5d, `shear_pin` 800c/1d | source-verified |
| Engine mutation | `engine/shop.ts#orderParts` — validates part id (`UNKNOWN_PRODUCT`), quantity via `Number.isFinite && Math.floor(q)>=1` (`VALIDATION_ERROR`), record cap (`RECORD_CAP_EXCEEDED` when a **new** line would exceed `MAX_PARTS_LINES=12`), cash (`INSUFFICIENT_FUNDS`), then appends/merges a `PartsLine` and debits cash | source-verified |
| Lead time | `addInfoDays({yearIndex,day}, profile.leadDays)` — wraps the 365-day year and increments `yearIndex` | source-verified |
| On-hand gate | `engine/shop.ts#onHandParts` — line is 0 while `arrivalOrdinal > now`, else `quantity` | source-verified |
| Ledger | `repairs` debit / `cash` credit, cash recomputed from `accountBalanceCents` | source-verified |
| Persisted state | `ExtendedSystemsState.shop.parts: PartsLine[]` (`partId, quantity, arrivesDay, arrivesYearIndex`); `assertShopState` caps lines at 12, uniqueness of `partId`, `quantity >= 0` | source-verified |
| Observation | `manage_shop action=status` returns `parts` and `bayHours`; alerts only fire on overdue service, not on parts arrivals | source-verified |

## Key defect (MSH-01)

`orderParts` merges an existing line by keeping the old arrival stamp:

```
parts[index] = {
  ...line,
  quantity: line.quantity + Math.floor(quantity),
  arrivesDay: line.arrivesDay ?? arrival.day,
  arrivesYearIndex: line.arrivesYearIndex ?? arrival.yearIndex,
};
```

Nothing in the engine ever resets `arrivesDay` to `null`/future after delivery
(confirmed: the only references to `arrivesDay` in `src/` are in `engine/shop.ts`).

Consequences:

- Once a part id has been delivered once, **every later order for that id is
  instantly on-hand** (the first arrival date is in the past and only `quantity`
  changes).
- A second order placed while the first is still in transit inherits the first
  order's ETA, so it becomes available when the first shipment lands rather than at
  its own `leadDays`.

This removes the persona's whole planning edge ("order parts ahead of need") after
the first purchase of each part id. The correct fix is to represent in-transit and
on-hand stock as separate quantities (or at minimum to advance `arrivesDay` to the
latest pending arrival and clear in-transit on arrival).

## Gate check

| Gate | Result | Note |
|---|---|---|
| Exposed | **Fail** | `quantity` / `partId` are not in the provider schema; `action` is a free string with no enum. |
| Reachable | **Pass** | No prerequisite; returns `OK` on any fresh state. |
| Executed | **Pass (source)** | Handler validates and mutates synchronously; cost is integer cents. |
| Effective | **Partial** | Cost, cash, cap and wrap-around year arithmetic are right; lead time is bypassed after the first order (MSH-01). |
| Observable | **Partial** | `status` shows parts and ETAs; the `order` result returns only `{id}` and hides the cost paid (MSH-31). |
| Settled | **Pass (source)** | Balanced ledger posting; cash recomputed; survives tick because it is plain state. |
| Repeatable | **Fail** | Repeat order on an existing part id is the defect path (MSH-01). |

## Evidence matrix

| Check | Evidence class | Result |
|---|---|---|
| Catalog ids/costs/lead days match `lat.md/machinery-labor.md` | source-verified | pass |
| Unknown part rejected with `UNKNOWN_PRODUCT` | source-verified | pass |
| Zero/negative quantity rejected | source-verified | pass |
| Fractional quantity rejected | source-verified | **fail (MSH-33: floored)** |
| Record cap (`MAX_PARTS_LINES`) enforced | source-verified | pass |
| Cash gate `INSUFFICIENT_FUNDS` | source-verified | pass |
| Year boundary on arrival | source-verified | pass (`addInfoDays` wraps) |
| On-hand excludes in-transit | source-verified | pass |
| Repeat/concurrent order respects lead time | source-verified | **fail (MSH-01)** |
| Provider schema admits `partId` + `quantity` | source-verified | **fail (MSH-13)** |
| Cost disclosed in the result | source-verified | **fail (MSH-31)** |
| Runtime order → arrival → on-hand | runtime-probed | **not re-probed** |
