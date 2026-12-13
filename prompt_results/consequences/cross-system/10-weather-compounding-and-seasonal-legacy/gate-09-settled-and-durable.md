# Gate 9 — Settled and durable

Repair cash, yield/quality loss, indemnity and NAV post once and survive snapshots, replay and year rollover. Evidence class: **source-verified**; replay not re-probed.

| Settlement | Once mechanism | Evidence |
|---|---|---|
| Burst pipe | Night billing authority + `burstCostPosted` marker cleared by the repair tool | `agronomy-charges.ts#settleAgronomyCharges`, `water-rights.ts#clearBurstFromField` |
| Tile repair | one work order per blowout; stamp cleared on completion | `tile-drainage.ts#applyTileBlowout` |
| Frost protection | `frostGuardActiveOn` (stronger guard wins) | `water-operations.ts#advanceWaterOpsNight` |
| Event loss / fire | event-id once keys (e.g. `fire-loss:<eventId>`) | `events.ts:930-970` |
| Campaign steps | event id includes year and campaign and step day | `events.ts:883-885` (dedupe) |
| Insurance | `pp_claim:`, `pp_paid:`, `pp_acres:` per policy/event/year | `insurance-engine.ts:574-640` |
| Harvest / yield loss | settled in the harvested lot's grade and value, once per order id | `crop-completion-harvest.ts` |
| NAV | pure projection of the same state | `scoring.ts#computeNav` |
| Snapshots | content-hashed, `(run_id,tick,state_hash)` deduped, re-verified on read | `snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow` |

## Year rollover

`assertStateInvariants` re-validates persisted fields on restore; `settleFieldWeatherAndSoil`, `advancePestPressure` and `computeNav` are pure reads of the same persisted legacy. Campaign events dedupe by a year-bearing id, which is why F10-01's repetition happens: the same campaign step is a *new* event in the next year.

## Verdict

Gate 9 passes for settlement durability. F10-01 is a schedule-semantics issue, not a double posting of one step.
