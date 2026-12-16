# Stage 6 — Frugal holding

**Verdict: not functional.** There is no lean/no-cooler flower holding path, and the documented holding action does not exist for ornamental lots.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | partial | `get_storage_status` is real; `hold_flowers` is only an alias to `hold_produce` | source-verified |
| Reachable | fail | `flowerCoolingGate` requires a serviceable cooler for harvest and holding (`infrastructure-assets.ts:435`); `hold_produce` refuses ornamental lots (`produceHoldingProfileForCrop` filters produce) | source-verified |
| Executed | partial | `advancePostharvestNight` and `advanceFlowerQuality` run and decay lots | source-verified |
| Effective | partial | no-cooler decay is modeled (`NO_COOLER_TEMPERATURE_C` = 24, `NO_COOLER_RH_PCT` = 55) but no action can set better conditions or `holdingMode` (MI-3) | source-verified |
| Observable | pass | expiry notices, cooler alerts | source-verified |
| Settled/durable | pass | one-time spoilage and cull disposal (25c/bunch) | source-verified |

## Trace

- Engine: `advanceFlowerQuality` (`flower-quality.ts:153`), `NO_COOLER_TEMPERATURE_C` (145), `NO_COOLER_RH_PCT` (146), `flowerCoolingGate` (`infrastructure-assets.ts:435`), `flowerCoolerCapacityGate` (506), `advancePostharvestNight`, `advanceFlowerEnterpriseNight` (`flower-enterprise.ts:980`).
- Tool: `hold_produce` (`storage.ts:3090`).
- Persisted state: lot storage quality (`holdingTempC`, `holdingRhPct`, `storageLossPct`), cooler structure.
- Observation: `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED` notices keyed by lot id.
- Ledger/NAV: cull disposal cost; cooler capital 400,000c.

## Notes

The no-cooler decay mode exists but is unreachable as a *choice*: the harvest itself is queued without a cooler, so the farmer cannot even get a flower lot into inventory to decay. The documented `holdFlowers` setpoint writer is absent (FF-2/MI-3). This is the critical gap for the persona.
