# Stage 2 — Parts

Goal: `manage_shop action=order partId=... quantity=...`; verify catalog part IDs,
integer quantity, lead days, cost, line caps, arrival-year boundaries, on-hand gating and
duplicate order settlement.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `order` action (`src/farmbench/tools/registry/shop.ts:59-70`) |
| Reachable | Pass | cash gate returns `INSUFFICIENT_FUNDS` |
| Executed | Pass (source) | `orderParts` validates part id, floors quantity, posts the ledger (`src/farmbench/engine/shop.ts:156-211`) |
| Effective | Partial | on-hand gating reads a single arrival stamp per part line (see MSH-02) |
| Observable | Pass | parts/status list shows lines and bay hours (`shop.ts:113-127`) |
| Settled/durable | Pass (source) | `repairs` debit / `cash` credit via `postLedgerEntry` (`shop.ts:134-153`) |
| Repeatable | Partial | a repeat order merges into the same line; see MSH-02 |

## Trace

- **Catalog:** `SHOP_PARTS` — oil filter 2,500c/2d, drive belt 4,000c/3d, hydraulic hose
  3,200c/2d, bearing 5,500c/5d, shear pin 800c/1d (`shop.ts:23-29`).
- **Caps:** `MAX_PARTS_LINES` = 12; a new part id at the cap returns `RECORD_CAP_EXCEEDED`
  (`shop.ts:169-174`).
- **Arrival:** `addInfoDays({yearIndex, day}, leadDays)` wraps the year correctly
  (`shop.ts:182-185`).
- **On-hand gate:** `onHandParts` returns 0 while `arrivalOrdinal > now` (`shop.ts:214-221`).
- **Ledger:** `repairs` debit, `cash` credit (`shop.ts:141-144`).
- **Source symbols:** `orderParts`, `onHandParts`, `SHOP_PARTS`.
- **Evidence class:** source-verified.

## Defect

When a part line already exists, `orderParts` adds the quantity but keeps the **old**
single arrival stamp (`arrivesDay: line.arrivesDay ?? arrival.day`). A line that is
on-hand (`arrivesDay: null`) becomes unavailable until the new lead time elapses, and a
line already in transit makes the newly ordered quantity available at the old ETA. That
is MSH-02.

Verdict: **partially functional** (ordering and payment work; stock timing is wrong on
repeat orders). Runtime: not re-probed.
