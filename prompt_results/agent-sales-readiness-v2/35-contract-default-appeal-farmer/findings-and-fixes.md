# Findings and fixes — contract default and appeal farmer (current-source re-run)

Severity: medium for cash-timing/outcome honesty and missing paired evidence, low for dead code and over-restoration. All findings **source-verified** unless labeled. Every claimed gap was re-opened against current `src/`; none was found fixed.

## Open findings

### F-01 — `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` is inert — Medium
`src/farmbench/engine/marketing-contracts.ts:150,848-850,912` computes a day+30 collection date and notice, but `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`:157`) makes `recoverableCents = 0` (`:851-853`) so no `collection` item is booked; `settleDueCollections` (`:310-358`) therefore never sees a default-related collection.
**Fix:** set a published positive recovery rate (e.g. 0.25) so the delayed collection is real, or remove the delay constant and document the haircut as an immediate write-off.

### F-02 — Appeal restores status but never cash — Medium
`tools/registry/market-channels.ts:141-305` charges a 25,000c fee, clears markers/blacklist and restores reputation/standing, but posts no positive cash entry; the haircut is permanent (`marketing-contracts.ts:916-927`).
**Fix:** report `cashRestoredCents:0`, `haircutPermanent:true` in the appeal result, or implement a disclosed recovery posting via `settleDueCollections`.

### F-03 — No paired default/appeal reference case — Medium
`docs/reference/scripted-year-baseline.json` has no such scenario; the per-lens counterfactual asserts only a cash delta. **committed-artifact.**
**Fix:** add two seed-1 scenarios asserting cash, receivable, default marker, blacklist, standing and reputation before/after appeal.

### F-04 — Seeded appeal draw is dead code — Low
`market-channels.ts:188-201` computes `uniform(...)` and returns `reviewDraw` (`:301`), but `granted = true` unconditionally (`:202`).
**Fix:** remove the draw or make it a disclosed bounded review step with the evidence gate still authoritative.

### F-05 — Flat +30 reputation restoration can over-restore a small default — Low
`recordDefaultReputation` applies −25 or −30 (`engine/reputation.ts:255-267`); `APPEAL_REPUTATION_RESTORATION_POINTS = 30` (`marketing-contracts.ts:160`) applied by `restoreDefaultReputation` (`:189-212`) restores a flat 30.
**Fix:** store the actual hit on the default marker and restore that amount.

## Confirmed working (no fix required) — all source-verified

- `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`marketing-contracts.ts:142`) applied to the deferred receivable at `:781-784` and posted to cash at `:785-811`.
- `settleDueCollections` (`:310-358`) posts real cash for scheduled collections and is live at `:944`.
- `buyerDefaultKey` (`:145`) live at `:303,779,1286`; blacklist written (`:883-887,1266-1270`) and gates settlement (`:1017-1019`) and sale tools (`markets-tool-sell-spot.ts:157-171`, `logistics.ts:1430-1443`).
- `recordDefaultReputation` (`reputation.ts:255-267`) live at `:941,1281`, observable via `get_market_standing` (`market-channels.ts:311`).
- `appealEvidenceSatisfied` (`marketing-contracts.ts:168-183`) live at `market-channels.ts:168`, with a clear `APPEAL_DENIED` path (`:169-179`).

## Fix order

1. F-01 / F-02 — make delay and appeal outcomes honest in cash terms.
2. F-03 — reference-prove both branches.
3. F-04 / F-05 — remove dead code and align restoration amounts.
