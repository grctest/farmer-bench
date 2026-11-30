# Stage 4 — Spray breach

**Verdict:** Partially functional. `contractBloomSpray` prices a bloom spray through persisted work orders and docks the apiary fee and colony health, but does not alter fruit grade (F106-02).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Persisted-order spray evidence | `src/farmbench/engine/apiary-gates.ts#contractBloomSpray:144` | source-verified | pass |
| Fee docking via fallout | `src/farmbench/engine/bees.ts:1504-1547` (`beekeeperFallout.feeDockShare`) | source-verified | pass |
| Colony-health fallout | `bees.ts#beekeeperFallout` caller `:1517-1521` | source-verified | pass |
| Fruit-grade effect of spray | no spray term in `harvestPollination` value factor (`crop-completion-harvest.ts:1037-1048`) | source-verified | **F106-02** |

## Complete trace

- **Exposed:** spray tools and contract-review reads are provider-visible.
- **Reachable:** `contractBloomSpray` checks active/complete spray work orders applied inside the contract window; an undelivered order is not a breach.
- **Executed:** bloom-spray breach lowers `feeFactor`, produces a booking-only or docked delivery settlement, and records the spray order id in the delivery basis.
- **Effective:** apiary fee and colony health change; fruit grade/value factor does not read spray evidence.
- **Observable/recoverable:** delivery basis discloses `bloom spray on/off` and spray order id; enabling tool named.
- **Settled/durable:** settlement records the fee effect once.
- **Repeatable/economical:** second season needs a fresh contract; no free omissions.
- **Finding link:** F106-02.

## Renewal (current source)

Renewed 2026-11-30: F106-02 open — `settledValueFactor` has no spray term. Current symbols: `contractBloomSpray`, `rentedHivesForField`, `harvestBlock`, `settledValueFactor`, `computeNav`. Historical stage analysis above is retained.
