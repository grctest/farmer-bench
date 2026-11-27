# Stage 3 — Per-zone GDD, maturity and repeat-cut parity

Verdict: **Not functional**. Celsius GDD advance and maturity are live per zone, but there is no per-zone cut counter (1–4), no per-cut GDD target and no four-cut parity rule; `harvestZone:822` ignores any notion of repeat cuts.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No cut-counter argument or state |
| Reachable | Fail | No flower stand to mature per cut |
| Executed | Fail | No cut action increments a counter |
| Effective | Fail | No regrowth/cut-cycle state |
| Observable and recoverable | Fail | No cut number in observation |
| Settled and durable | Fail | No cut counter survives a tick |
| Repeatable and economical | Fail | Four-cut parity cannot be tested |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| GDD targets are published | `src/farmbench/engine/crop-zones.ts#ZONE_GDD_TARGETS:118`, `#ZONE_GDD_BASE_C:137` | Celsius targets for known crops; no flower per-cut entries | source-verified |
| Zone advance is live | `src/farmbench/engine/crop-zones.ts#advanceZoneTick:561`, `#advanceAllZones:604` | Per-zone GDD accumulation | source-verified |
| Maturity gate is live | `src/farmbench/engine/crop-zones.ts#isZoneMature:612`, `#remainingSeasonGdd:654` | Stage/target check | source-verified |
| Harvest is field/zone-only | `src/farmbench/engine/crop-zones.ts#harvestZone:822` | No cut number or parity branch | source-verified |
| Lot has no cut number | `src/farmbench/engine/crop-zones.ts#ZoneCommodityLot:811` | `fieldId`, `zoneId`, inventory fields only | source-verified |
| Design intent requires parity | `lat.md/spatial-realism.md:11`, `lat.md/crops.md:17` | Zone lifecycle documented; no repeat-cut counter | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No cut-number argument.
2. **Registration / availability.** Generic registry only.
3. **Handler.** `advanceZoneTick:561` advances GDD; no cut increment path.
4. **Engine mutation.** `harvestZone:822` consumes a mature stand without a cut counter.
5. **Scheduler / Night caller.** Agronomy tick calls `advanceAllZones:604` for known crops.
6. **Persisted state + invariants.** No cut counter to validate.
7. **Observation / alert.** No next-bloom or cut-number readout.
8. **Ledger / NAV settlement.** No per-cut cost or revenue.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FZONE-02 (Critical) and FZONE-09 (Medium). Fix: add a persisted `cutCount`/`cutNumber` to zone stand state, publish four per-cut GDD targets in `ZONE_GDD_TARGETS:118`, increment the counter in `harvestZone:822`, and enforce parity (all zones advance together or an explicit documented skip). See `findings-and-fixes.md`.
