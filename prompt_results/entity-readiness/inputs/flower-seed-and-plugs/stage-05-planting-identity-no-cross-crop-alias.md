# Stage — Planting identity: no cross-crop alias (flower_seed_and_plugs)

`requireSeedInventoryForPlantOrder` binds a lot to the requested crop; `isSeedProductId`, `refugeOrderGate` and `relicenseSeedLot` support the gate. No `SEED_BUSHEL_CROP` alias is extended to flower crops (their rates are seeds/ac). No silent cross-crop alias found.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Plant gate | input-market.ts#requireSeedInventoryForPlantOrder (1297) | source-verified | present |
| Identity gate | varieties.ts#seedLotPlantingEligibility (333) | source-verified | present |
| Flower alias | SEED_BUSHEL_CROP has no flower rows (seed-populations.ts:89-98) | source-verified | correct |
| Flower saved-seed rule | no flower branch in seedLotPlantingEligibility | source-verified | absent |

## End-to-end trace

- **Public tool/action:** `plant_field` work order.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Guard checks available quantity + crop identity before booking.
- **Engine mutation:** Stand created only with a matching lot.
- **Scheduler/Night:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** No crop substituted by alias.
- **Observation:** Enabling tool disclosed.
- **Ledger/NAV:** Inventory consumed once.

## Related findings

- F-04 (no flower-specific saved-seed rule).

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
