# Stage — Purchase and inventory (compost (Finished compost, 4,200¢/acre))

The catalog SKU is orderable (`order_input` → `placeInputOrder`/`deliverDueInputOrders`) into `state.inventory`, but the amendment application path never consumes that inventory — it debits cash directly. The prompt's purchase→inventory→apply chain does not exist (finding inventory).

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Order path | input-market.ts#placeInputOrder (532), #deliverDueInputOrders (976), #mintOrderedSeedLot | source-verified | present |
| Deposit/lead | input-market.ts#SEED_ORDER_DEPOSIT_PCT=0.1 (293), #seedOrderDepositCents (302), #inputDeliveryEtaTick | source-verified | present |
| Application consumes inventory? | applySoilAmendment (soil-amendments.ts:142-240) reads `state.finance.cashCents` only | source-verified | absent |
| Cash debit once | postLedgerEntry (ledger.ts:141) one fertilizer/cash pair (:206-218) | source-verified | present |

## End-to-end trace

- **Public tool/action:** `order_input` (registry/inputs.ts) for the catalog SKU; `apply_soil_amendment` uses a direct cash debit, not a lot.
- **Registration/availability:** `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:578) is the single ordered registry; `providerVisibleTools` (:736) and `exportToolSchemas` (:802) expose the provider surface; `availableToolsForState` (:714) applies the state/phase predicate and `findTool` (:674) resolves names. The dispatcher (`invokeTool`, src/farmbench/runner/dispatcher.ts:835; `availableToolsForState` call at :496) validates (`validateToolArgs`) and normalizes (`normalizeToolArgKeys`) arguments before dispatch.
- **Handler:** `placeInputOrder` debits deposit once; `applySoilAmendment` checks `state.finance.cashCents >= costCents` (:186).
- **Engine mutation:** Order → inventory lot; application → ledger + field.amendments record (:206-231).
- **Scheduler/Night:** `inputDeliveryEtaTick` drives delivery on the published lead; Night settlement via `postLedgerEntry` (src/farmbench/engine/ledger.ts:141) posts balanced debit/credit entries once and `accountBalanceCents` (:203) derives cash from the ledger; `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:106) runs at commit boundaries; `runTick` (src/farmbench/engine/tick.ts:80) advances four phases/day and Night systems (src/farmbench/engine/finance/lending-night.ts, src/farmbench/engine/scheduler/index.ts) run settlement; `scoreFarmRun` (scoring.ts:968), `computeNav` (:757) and `computeDetailedNav` (:1484) consume persisted state.
- **Persisted state/invariants:** `state.inventory` lot and `field.amendments`; `postLedgerEntry` (src/farmbench/engine/ledger.ts:141) posts balanced debit/credit entries once and `accountBalanceCents` (:203) derives cash from the ledger; `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:106) runs at commit boundaries; `runTick` (src/farmbench/engine/tick.ts:80) advances four phases/day and Night systems (src/farmbench/engine/finance/lending-night.ts, src/farmbench/engine/scheduler/index.ts) run settlement; `scoreFarmRun` (scoring.ts:968), `computeNav` (:757) and `computeDetailedNav` (:1484) consume persisted state.
- **Observation:** `buildObservation` discloses on-order/inventory; no lot is consumed by application.
- **Ledger/NAV:** Deposit/debit posted once each; no double-post path found.

## Related findings

- F inventory (no inventory-consuming path).

## Resolved / now-fixed since prior audit

**Confirmed already fixed (source-verified pass):** the long-duration expiry work is present — `durationDays`, `untilYearIndex`, `amendmentDurationDays` and `amendmentEndOrdinal` (soil-amendments.ts:94-130) keep a 730-day record from shrinking to the 730-capped `untilDay` stamp. No stale finding was newly resolved in this re-run; the findings indexed in `findings-and-fixes.md` remain open in current source.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, full check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
