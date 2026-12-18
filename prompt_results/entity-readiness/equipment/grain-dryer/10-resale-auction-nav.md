# Stage 10: Resale, auction and NAV

**Stage verdict: Not functional** — **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | FAIL | No sell/dispose tool targets the dryer; `sell_machine`/`auction` tools target machines, `sell_automation` targets automation assets. |
| Reachable | FAIL | No dryer id can be supplied to a disposal action. |
| Executed | FAIL | `dryerAuctionSettlement`/`withDryerDisposed` are dead helpers. |
| Effective | FAIL | Resale never follows dryer condition; a worn/failed dryer has no lower realized price. |
| Observable and recoverable | N/A | No disposal path exists to reject or recover. |
| Settled and durable | FAIL | `scoreFarmRun` has no dryer bucket; fuel liability is only cash burn, never a scored receivable/liability. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; resale value unobservable. |

## Complete trace

- **Public tool/action + schema.** `sell_machine`/`machine_auction` (`machinery-auction.ts`, `machinery.ts` registry) accept machine ids; `sell_structure` accepts structure ids; `sell_automation` (`operations.ts#769-810`) accepts automation asset ids. None accepts a `dryer` id or `DryerAssetState` key. `buy_automation`'s schema has no dryer-specific key (`input-schema-fallbacks.json#buy_automation`).
- **Registration / availability predicate.** `src/farmbench/tools/registry/storage.ts#storageToolEntries` has no disposal action for the dryer; `manage_storage` action list ends at `refuel_dryer`/`move` (#2385-2404).
- **Handler / engine mutation.** `src/farmbench/engine/machinery.ts#dryerResaleValueCents` (2067-2070) delegates to `resaleValueAtCondition` (506+); `#dryerAuctionSettlement` (2085-2088) computes gross via `auctionRealisedGrossCents` (1954+); `#withDryerDisposed` (2096+) removes `state.dryer`. **All three have zero callers in `src/`** (source-verified grep). `resaleValueAtCondition`/`auctionRealisedGrossCents` have live callers for `state.machinery.machines` and structures only (`registry/machinery.ts#818/#1594`, `machinery-auction.ts#214`).
- **Condition dependence.** If wired, `dryerResaleValueCents` would scale from `fullResaleValueCents` by condition (mirroring machines' stable full-condition basis, `machinery.ts#258/#561-587`), so a worn/failed dryer would be worth less. No live path realizes it.
- **Ledger/NAV.** `postLedgerEntry` would post one sale line; none is reachable for the dryer. `src/farmbench/engine/scoring.ts#scoreFarmRun` (1291+) contains **no** `dryer` token (grep), so neither dryer capital nor any outstanding fuel receivable is scored. `lat.md/machinery-labor.md#75` documents machine auction/resale authorities; the dryer is not among them.
- **Evidence class:** source-verified.

## Entity-specific checks

- `resaleValueAtCondition`/`auctionRealisedGrossCents` live callers of a dryer sale? **No** — only machines/structures.
- Price from source truth, not caller label? **Would be** if wired (helpers are pure over condition/fullResaleValueCents), but there is no path.
- Cash and NAV post once? **No dryer posting exists.**
- Worn/failed dryer worth less? **Not realized.**
- Disposal removes dryer + controller together? **No** — no disposal action; `sell_automation` can remove the controller independently but leaves any dryer behind.
- `scoreFarmRun` counts dryer and fuel liability? **No.**

## Findings

- **GD-06 / GD-ASSET-DEAD — High** — dryer cannot be acquired, sold or valued; NAV blind.
- **GD-CTRL — High** — controller removal/durability is a separate automation seam; no coupled disposal.

Back to the [pack index](../README.md).
