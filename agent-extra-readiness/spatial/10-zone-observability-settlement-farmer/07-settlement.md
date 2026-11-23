# Stage 7 — Settlement

## Question

Is `applyZoneCompletion` idempotent with no double-counted settlement, and does it actually settle each planted zone exactly once?

## Intended contract (docs)

`lat.md/engine-support.md#Zone commits and spatial health` (line 57) says `applyZoneCompletion` "commits completed zones" and `applyZoneDECommit` "applies directed-enterprise zone effects". `src/farmbench/engine/scheduler/zone-commit.ts:12-15` claims: "Idempotency: `commitZone` is checked first; re-committing a zone is a strict no-op returning the identical state reference." `lat.md/scheduler.md#Coverage encoding and zone commits` (line 23) says per-zone commits compose to the legacy whole-field multiplier at 100%.

## What works

- In **production**, the two-helper sequence is correct. The live caller `src/farmbench/engine/scheduler/index.ts:447-479` iterates `newlyCompletedZones`, calls `applyZoneCompletion` (line 452), then **explicitly** calls `commitZone` (line 459), then `applyZoneDECommit` (line 472). `newlyCompletedZones` (`work-orders.ts:946-956`) filters on progress crossing 100%, so a persisted completed zone is not re-entered.
- `zoneFactor(legacy, fraction)` composes correctly: `zoneFactor(0.5, 0.25) = 0.8409` per zone; four such zones compose to 0.5 (probe3-settlement `stage7_zoneFactor`).
- **Real settlement is idempotent in the D/E helper.** With a mature harvest zone and the real crop catalog, `applyZoneDECommit` minted exactly one lot `L-F-001-Z-01-corn` (8 bu with real catalog pricing), set the zone `fallow`, and a second call left the inventory at 1 lot (probe3-settlement `applyZoneDECommitHarvest`).
- **C-owned ops are not double-applied in production.** The end-to-end probe shows each of Z-01/Z-02/Z-03 committed once with three `ZONE_COMPLETE` notices and final `committedZones: ['Z-01','Z-02','Z-03']` (probe4-e2e-plant).

## What is broken or missing for an AI agent

- **`applyZoneCompletion` is not intrinsically idempotent.** Its body checks `order.committedZones?.includes(zoneId)` but never stamps the bit — line 89 is `void commitZone;`, a no-op — despite the "stamps the idempotent bit" comment at lines 60–64. Seed-1 probe with a non-zero residue: two direct calls without `commitZone` took residue 1000 → 840.90 → 707.11 (i.e. `0.5^0.25` applied twice); with the commit bit set the re-entry is a no-op (`event: null`) (probe3-settlement `tillIdempotency`). Any caller other than `scheduler/index.ts` that trusts the documented contract can double-apply field effects.
- **`applyZoneCompletion` alone does not settle harvest.** On a mature active harvest zone it returns `committed:true` and a `ZONE_COMPLETE` emit, but inventory stays 0→0 and the zone stand stays `active` (probe3-settlement `applyZoneCompletionHarvest`). The D/E-gated ops deliberately apply no agronomic effect (`zone-commit.ts:9-11`); the settlement lives only in `applyZoneDECommit`. An agent (or a future caller) that drives only the named "zone completion" helper gets a completion event with no economic effect — exactly the "advisory-only record" the audit is meant to flag.
- **Missing catalog silently disables harvest settlement.** `applyZoneDECommit` returns state unchanged when `referencePriceCentsPerUnit` resolves to 0 (`crop-zone-commit.ts:231-236`). A direct helper caller that omits the crop catalog gets no lot and no error. The live scheduler is safe because `options.crops` is always supplied (`dispatcher.ts:394`, `scheduler/index.ts:1244-1256` fails crop settlement when absent).

## Fix

1. Make `applyZoneCompletion` actually stamp the bit: return the committed `WorkOrderState` in `ZoneCommitResult` (e.g. `order: commitZone(order, zoneId)`) or accept a `committed` argument and call `commitZone` internally; delete the `void commitZone;` no-op. Update `scheduler/index.ts:459` to use the returned order instead of calling `commitZone` separately.
2. Rename/document the split explicitly: `applyZoneCompletion` = coverage bit + `ZONE_COMPLETE` event only; `applyZoneDECommit` = agronomic/economic settlement. Have the `ZONE_COMPLETE` event carry `settled:boolean` so an agent can distinguish a bit-only completion from a settled one.
3. In `applyZoneDECommit` harvest, fail loudly (or record a `NO_REFERENCE_PRICE` notice) when `referencePriceCentsPerUnit <= 0` instead of silently returning state; keep the live `options.crops` requirement as the primary guard.

## Evidence citations

`src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion:65-91` (no-op at 89), `#applyProportionalFieldEffect:94-180`; live caller `src/farmbench/engine/scheduler/index.ts:447-479` (452/459/472); `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit:90-471` (reference-price guard 231-236, harvest 217-308); `src/farmbench/engine/scheduler/work-orders.ts#newlyCompletedZones:946-956`, `#commitZone:963-975`; `--seed 1` probe fields `tillIdempotency`, `applyZoneCompletionHarvest`, `applyZoneDECommitHarvest`, probe4-e2e-plant `woFinal.committedZones`.
