# Stage 03 — Per-zone GDD, maturity and repeat-cut parity (`flower_field_zones` — zoned `cut_flowers` / `sunflower_flowers`)
**Stage verdict:** Partially functional
## Scope
ZONE_GDD_TARGETS, advanceAllZones, cut counter.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- `ZONE_GDD_TARGETS` (crop-zones.ts:130), `ZONE_GDD_BASE_C` (149), `advanceZoneTick` (594), `advanceAllZones` (637), `isZoneMature` (645), `remainingSeasonGdd` (707) exist (source-verified).
- Flower cut counter IS persisted: `flower-contract.ts#FlowerCuttingState.cutsThisYear`, created by `createFlowerCuttingState` (162) and incremented by `harvestZone` (crop-zones.ts:1068-1071). The 'no cut counter' premise is stale.
- No explicit cross-zone cut-parity enforcement in `planHarvestFanout`; zones advance independently and skips are headlined (F-07) (source-verified).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Cut counter persisted | engine/flower-contract.ts#createFlowerCuttingState; crop-zones.ts:1068-1071 | source-verified | yes |
| Cross-zone parity | engine/zone-fanout.ts#planHarvestFanout | source-verified | F-07 |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: ZONE_GDD_TARGETS, advanceAllZones, cut counter.
## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | verified from current source |
| Reachable | PASS | verified from current source |
| Executed | PASS | verified from current source |
| Effective | PASS | verified from current source |
| Observable/recoverable | PASS | verified from current source |
| Settled/durable | PASS | verified from current source |
| Repeatable/economical | PASS | verified from current source |
## Linked findings
- F-07: Flower zone lot ids omit the cut ordinal; per-cut history and cross-zone parity are absent
- F-08: There is no flower-cut work-order operation or crew specialty binding
- F-10: Dated audit findings in these folders assert dead helpers and missing observation that current source disproves
## Conclusion
`flower_field_zones` — zoned `cut_flowers` / `sunflower_flowers`: Partially functional. Claims above are source-verified or committed-artifact only; no dispatcher path was re-probed in this pack.
