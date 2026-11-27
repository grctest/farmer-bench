# Stage 3: Drying

Trace batch capacity, accepted/overflow bushels, target moisture, fuel/cost, heat damage and ledger; verify caller throughput/fuel/rate cannot fabricate cheaper or larger drying.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`manage_storage` (`storage/M/A/E`, actions estimate/dry/dry_batch) and `store_grain` (`storage/M/A/E`) in storage.ts.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | storage.ts#storageToolEntries | source-verified | Pass |
| Executed | drying.ts#planDryerBatch:590 → storage.ts:655; #dryGrainLot:436 → storage.ts:707/833 | source-verified | Pass |
| Caller-truth integrity | storage.ts:623-629 ignoredDryerArgs; drying.ts:616-625 hard cap | source-verified | Pass |
| Effective | heatDamageShare storage.ts:662-668/726-730 | source-verified | Pass |
| Observable | acceptedBu/overflowBu/ignoredArgs | source-verified | Pass |
| Settled/durable | fuel ledger posting | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `manage_storage` (M/A/E, `estimate`/`dry`/`dry_batch`), `store_grain` (M/A/E)
- **Registration and availability predicate:** Requires an owned lot and dryer capacity.
- **Handler / dispatcher validation & normalization:** Inline dryer resolver uses persisted dryer state; caller `capacityBuPerHour`, `fuelLitresPerBu`, `rateCentsPerBu`, `dryingTempC`, `exposureHours` are echoed as ignored (storage.ts:623-629).
- **Engine mutation:** `dryGrainLot` rounds to whole bushels and re-prices value; heat share applied.
- **Scheduler / Night caller:** No deferred drying; synchronous mutation.
- **Persisted state and invariants:** Integer quantity and unique lot IDs validated.
- **Observation / alert / recovery:** Partial capacity returns an explicit `reason` rather than a false full success (storage.ts:955-974).
- **Ledger / NAV settlement:** Fuel cost posted from the catalog band.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
