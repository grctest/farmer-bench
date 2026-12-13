# Stage 4 - Condition and mortality

Goal: reserve quality, condition drift and daily mortality after hazard exposure persist across ticks and are observable before irreversible head loss. Source-only: no fixed seed, no runtime probe; runtime behaviour is **not re-probed**.

## Trace

| Element | Exact source | Source-verified detail |
| --- | --- | --- |
| Reserve quality | `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` (line 297), consumed by `get_herd_status` (`foundation.ts:392`) and `herdRationStatus` | Alerts for low feed quality, frozen water and under-one-day cover, computed from the same quality shares that drive mortality. |
| Condition drift | `src/farmbench/engine/livestock-reserves.ts#conditionDrift` (line 138) | Starts at `+0.02`/day, subtracts up to `0.35` water, `0.25` feed and `0.2` disease. Called on the herd tick path. |
| Daily mortality | `src/farmbench/engine/livestock-reserves.ts#dailyMortality` (line 196) | Night-only via `settleMortality`; base `0.0002`/day plus cause-specific rates; rounds head loss up only at rates >= 0.5. |
| Hazard exposure to condition | `livestock-tick-helpers.ts#herdSufficiency` (conditionOffset, lines 292-304) + `feedQuality` scaling (line 310-318) | Hazard health penalty directly lowers the condition offset; zero feed quality removes the reserve intake so `feedSufficiency` falls and `dailyMortality`'s shortage term bites. |
| Persistence | `HerdState.healthPct`, `conditionScore`, `feedLot`, `feedQuality`, `feedReserve*` | Written each tick through `tick.updateLivestock`; the active lot stays the same until the agent feeds another lot or the lot is exhausted. |
| Prior to head loss | `get_herd_status` (health/condition/reserves/alerts), `get_storage_status` (moisture, mycotoxin, heating, next-day spoilage) | Both readable in M/A/E before the Night settlement. |

## Evidence matrix

| Gate | Verdict | Evidence class | Exact symbol | Note |
| --- | --- | --- | --- | --- |
| Exposed | Pass | source-verified | `reserveQualityReport`, `get_herd_status` | Reserve block is published. |
| Reachable | Pass | source-verified | - | A hazardous active lot is reachable by feeding a damp/contaminated lot. |
| Executed | Pass | source-verified | `settleMortality`, `dailyMortality` | Night settlement runs through `advanceHerdForTick` -> `settleMortality`. |
| Effective | Partial | source-verified | `settleMortality` | Hazard mortality enters only at Night and is capped by head count; copper head loss is immediate in the handler. The four-phase health charge (FH-4) makes condition decline faster than the documented nightly figure. |
| Observable | Partial | source-verified | `get_herd_status`, `feedHazardLotNotice` | Health/condition visible; the hazard notice is missing for damp/spoiled lots (FH-2) and no alert projection exists (F4), so a repeated hazardous lot can be invisible while it drains health. |
| Settled | Pass | source-verified | `livestockWriteOffEntries`, `postLedgerEntry` | Night mortality books the write-off; copper deaths do not (FH-9). |
| Repeatable | Pass | source-verified | - | State persists across ticks and the lot stays bound until replaced. |

## Stage verdict

**Partially functional.** The condition/mortality consequence is real and persisted, but observability before head loss is weaker than the design intends: the notice can be suppressed exactly when dampness or spoilage - not an ingredient name - is the trigger, and no alert is projected from the persisted hazard seam.
