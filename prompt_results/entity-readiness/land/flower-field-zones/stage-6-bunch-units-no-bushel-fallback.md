# Stage 6 — Bunch/stem units and the no-bushel-fallback rule

Verdict: **Not functional**. `harvestZone:822` derives quantity from bushel-style yield, applies test weight and `ZONE_SAFE_MOISTURE_PCT:171`, and produces grain grades; there is no bunch/stem unit for a flower zone lot.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No bunch/stem unit argument |
| Reachable | Fail | No flower lot |
| Executed | Fail | `harvestZone:822` runs grain math for any mature zone |
| Effective | Fail | No integer bunch quantity |
| Observable and recoverable | Fail | No bushel-fallback refusal |
| Settled and durable | Fail | No bunch lot persisted |
| Repeatable and economical | Fail | No four-cut bunch reconciliation |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Zone yield cap is bushels | `src/farmbench/engine/crop-zones.ts#ZONE_CATALOG_MAX_YIELD_BU_AC:164` | Published bu/ac ceiling | source-verified |
| Safe moisture is grain | `src/farmbench/engine/crop-zones.ts#ZONE_SAFE_MOISTURE_PCT:171` | 15.5% grain moisture gate | source-verified |
| Harvest uses test weight/moisture | `src/farmbench/engine/crop-zones.ts#harvestZone:822` | `testWeight`, moisture, `harvestGrade`, sample/high-moisture/light-test-weight grades | source-verified |
| Lot id is field-zone-crop only | `src/farmbench/engine/crop-zones.ts#harvestZone:887` | `` `L-${fieldId}-${zoneId}-${cropId}` `` (no cut number) | source-verified |
| Inventory lot is generic | `src/farmbench/engine/crop-zones.ts#ZoneCommodityLot:811` | `fieldId`, `zoneId`, generic inventory fields | source-verified |
| Search for flower units in zone code | `crop-zones.ts` | No `bunch`/`stem` unit | source-verified |
| Design intent forbids fallback | prompt §3.6 (committed) | Flower lots must be bunches/stems, never bushels | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No bunch unit argument.
2. **Registration / availability.** Generic registry only.
3. **Handler.** `harvestZone:822` produces a bushel-based lot for any crop that resolves.
4. **Engine mutation.** No flower bunch lot.
5. **Scheduler / Night caller.** No flower cut order.
6. **Persisted state + invariants.** No bunch quantity to validate.
7. **Observation / alert.** No unit disclosure.
8. **Ledger / NAV settlement.** No bunch-based price.
9. **Exact symbols / evidence class.** Source rows **source-verified**, prompt row **committed-artifact**.

## Findings

FZONE-03 and FZONE-04 (Critical). Fix: branch in `harvestZone:822` so flower crops produce integer bunch quantities and never consult `ZONE_CATALOG_MAX_YIELD_BU_AC:164`, `ZONE_SAFE_MOISTURE_PCT:171` or test weights; return `NO_BUSHEL_FALLBACK` if a grain path is attempted for a flower lot. See `findings-and-fixes.md`.
