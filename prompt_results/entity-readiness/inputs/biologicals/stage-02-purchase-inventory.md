# Stage 2 — Purchase and inventory (`mycorrhizal_inoculant / seed_treatment`)

Both SKUs are orderable into inventory; the paid application debits cash directly and does not consume a lot, but the seed-treatment profile has a separate live prepaid path that credits a treated seed lot at planting without a second charge.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Purchase tool | `placeInputOrder` (input-market.ts:534), `deliverDueInputOrders` (:985) | source-verified | present |
| Paid application inventory read | none in `applySoilAmendment` | source-verified | gap (F-02) |
| Prepaid seed-lot path | `recordPrepaidAmendment` (soil-amendments.ts:303-339) ← crop-completion.ts `applyPlantCompletion` | source-verified | present |
| Cash debit | one balanced posting per paid application (:206-218) | source-verified | present |
| Rejected purchase | `INSUFFICIENT_FUNDS`, state unchanged (:186-188) | source-verified | present |

## Complete trace

- **Public tool/action:** `order_input` (both SKUs), `apply_soil_amendment`, plus planting of a treated seed lot.
- **Registration/availability:** shared registry/availability/dispatcher chain.
- **Handler:** paid path charges cash; prepaid path records the same profile on the field with no charge.
- **Engine mutation:** `recordPrepaidAmendment` writes `durationDays`/`untilYearIndex` identically to the paid path (:324-335).
- **Scheduler/Night caller:** crop-completion.ts calls `recordPrepaidAmendment` at planting; Night agronomy reads the record.
- **Persisted state/invariants:** `runTick` (tick.ts:80), `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** status tool and alerts disclose both paid and prepaid records.
- **Ledger/NAV:** paid path posts once; prepaid path posts nothing.

## Related findings

F-02 (no inventory-consuming paid application path).

## Resolved / now-fixed

**Confirmed fixed:** the historical "treated seed double-charges the treatment" concern is closed — `recordPrepaidAmendment` is called by `applyPlantCompletion` and posts no ledger entry.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-02`. No runtime provider or full suite was run.
