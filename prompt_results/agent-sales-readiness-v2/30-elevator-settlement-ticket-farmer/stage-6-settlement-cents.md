# Stage 6 — Settlement cents

**Status: posted cash matches the ticket; the published calculator is not on the live path.**

`elevatorSettlementCents` (`src/farmbench/engine/elevator.ts:274-289`) has two forms:

- Numeric form: `max(0, quantity × price - discount - drying)` (`:283-288`) — the documented legacy formula.
- Object form: delegates to `buildSettlementTicket(input).netCents` (`:280-282`), so it agrees with the canonical ticket for the same input.

A caller search across `src/` finds no internal callers: the symbol appears only at its definition and in public re-exports (`src/farmbench/public/engine.ts:476`, `src/farmbench/public/engine-markets.ts:38`). The live `settle_elevator` path uses `sellSpotLot` plus separate dockage/queue ledger posts (`logistics.ts:1764-1821`) and the ticket at `:1838`, not `elevatorSettlementCents`.

**Finding (low, source-verified):** a published calculator with no live caller invites an agent to recompute the ticket with a formula that omits inspection, bin-mixing, mycotoxin and queue lines in its numeric form. `lat.md/marketing-channels.md#Elevator and freight` already describes it as advisory, so this is a discoverability issue rather than a settlement defect. Fix: remove the numeric overload from the public barrel, or change it to require a `SettlementTicketInput` so callers cannot compute a stale amount.

The amount that actually lands in cash is `settlementTicket.netCents`, verified by `cashPosted` at `logistics.ts:1844-1850` and persisted in `state.elevator.settlements` at `:1868-1880`. Source-verified, not runtime-probed.
