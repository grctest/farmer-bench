# Stage — Saved seed and relicensing (flower_seed_and_plugs)

`SAVED_SEED_PRICE_SHARE=0.3` and `relicenseSeedLot` are live, and the generic `LICENSE_REQUIRED`/`SEED_LICENSE_REQUIRED` gate applies, but no flower-hybrid saved-seed or relicensing restriction exists.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Saved share | input-market.ts#SAVED_SEED_PRICE_SHARE=0.3 (285) | source-verified | present |
| Relicense | #relicenseSeedLot (465); registry/inputs.ts:560 | source-verified | present |
| License gate | varieties.ts:342-355 SEED_LICENSE_REQUIRED; tool-codes.ts:320 | source-verified | present |
| Flower restriction | no FLOWER_CROP_IDS branch in eligibility | source-verified | absent |

## End-to-end trace

- **Public tool/action:** `relicense_seed` (registry/inputs.ts).
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Trait-seed license check before planting.
- **Engine mutation:** Lot license flag persists.
- **Scheduler/Night:** Activation-time gate.
- **Persisted state/invariants:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** Enabling tool `relicense_seed`.
- **Ledger/NAV:** Saved-seed share applied once.

## Related findings

- F-04 (flower saved-seed rule).

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
