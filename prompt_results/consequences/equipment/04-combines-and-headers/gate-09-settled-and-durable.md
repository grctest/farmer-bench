# Gate 9 — Settled and durable

**Gate verdict: PASS for the live postings; PARTIAL where the tank and cleanout seams cannot settle.**

## Posting inventory (source-verified)

| Leg | Posting | Once guard | Durability |
|---|---|---|---|
| Harvest lot | one `L-<order id>` minted with `combineLossApplied: true` | one lot id per order | inventory + harvest report |
| Stone/rock repairs | `repairs`/cash (plus condition write) | one completion per order | journal |
| Harvest cost | `crop_*`/cash via `postHarvestLedger` | per order | journal |
| Straw byproduct | separate `L-<order id>-STRAW` lot | one per order | inventory |
| Fuel/wear | `fuel`/inventory or cash; `repairs`/cash | per progressed pass | journal |
| Repair | `repairs`/cash/inventory | `repairLedgerOnceKey` | journal |
| Fire loss/cleanup | `losses`/cash | per-fire keys | journal |
| Tank unload | inventory relocation only (no ledger) | lot split lineage | inventory |
| Grain-path cleanout | **never settles** | n/a | n/a |

## Duplicate-hook checks

- `hasCombineLossApplied` and the lot id prevent a second combine loss from the
  machinery tick or a replay.
- Harvest completion runs once per order; the stand is removed, so a second
  attempt throws or no-ops.
- Repair/fire legs are once-keyed.
- `unload_grain` splits the boundary lot deterministically and keeps the
  remainder's lineage, so repeated unloads cannot duplicate grain.

## NAV reconciliation

The lot's `valueCents` enters inventory NAV; the machine's `resaleValueCents`
enters machinery NAV after every condition write. Harvest expenses and repairs
reduce cash once. The absent tank constraint means no capacity-driven NAV loss
occurs at baseline.

## Evidence

Source-verified. Replay execution: **not re-probed**.
