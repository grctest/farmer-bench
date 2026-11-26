# Stage 09 — Profit, invariants and repeatability — waste duty

Gate classification: **Invariants Partial (F-07); Economics source-derived only**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 500¢/spill-unit base | `waste-system.ts:23`, `#spillPenaltyCents:135-146` |
| source-verified: 8,000¢ `manure_storage` duty cost, never charged | `waste-system.ts:87`, `:126-132` (re-export only) |
| source-verified: inspection liability capped at cash | `automation.ts:269-280` |
| source-verified: no NAV bucket | `scoring.ts#navCore:722-743` |
| source-verified: `assertWasteState` in invariant hub | `state/invariants.ts:87,141` |
| committed-artifact: reference profitability seed-specific | `README.md:3-5` |

## Full implementation trace

Public tool/action: waste collection/spill tools plus adjacent manure storage tools.

Schema/registration: all single, no placeholders.

Availability: optional seam; cash for fines.

Handler → engine mutation: collection stamps pickup; spill fines post; duty costs never post.

Scheduler/Night: both Night callers live.

Observation/alert: partial (stage 07).

Ledger/NAV/settlement: balanced fines; no compliance NAV bucket.

Invariants: margin/marker dedupe validated.

Evidence class: source-verified arithmetic; no runtime probe.

## Economics (source-derived, not runtime)

An uncontained spill of quantity 10 costs 10 × 500 = **5,000¢** once (`advanceWasteNightTick`), and the Night inspection can post a further liability capped at current cash (`automation.ts`). The published `manure_storage` duty cost of 8,000¢ is never charged because `wasteDutyCostCents` has no caller (F-14), so routine compliance is under-priced. No fixed-seed waste-duty margin was measured; generic reference-year profitability does not establish entity economics.

## Conclusion

Fines are durable and once-only, but the duty-cost and rider paths are dead, observation is caller-sensitive, and no waste-duty asset or liability reaches NAV. No runtime success claimed.
