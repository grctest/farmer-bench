# Prompt: The live animal auction farmer

Audit of FarmBench's sealed-bid live-animal auction surface under `--seed 1`.
Prompt: `prompts/sales-prompts/43-live-animal-auction-farmer.md`.
Re-derived from current `src/` and `lat.md/` on 2026-12-29, with runtime dispatcher probes.

## Verdict

**ENFORCED (post-implementation, 2026-12-31).** Every finding in
[findings-and-fixes.md](findings-and-fixes.md) is implemented and verified except F-08
(the full 365-day tick sweep is environment-limited at ~3.5 s/phase ≈ 1.4 h; persistence
is verified over a phase tick instead):

- Reserve failure is reachable through the public tool via the published
  `reserveBasis: 'book' | 'premium'` choice (no caller price), leaves the herd unsold, and
  records a real once-keyed failed-sale fee, an `AUCTION_UNSOLD` notice and a herd
  `lastAuctionOutcome`.
- The auction action is surfaced in the provider schema enum, description, observation
  `opportunities`, `get_profit_levers`, weight-class `outlets` and `get_herd_status`.
- `get_auction_quote` reuses the live `auctionLotPricing` authority (same book value,
  welfare multiplier, seeded ladder, reserve) and points at
  `manage_livestock action:auction`.
- Auction settlement writes buyer standing (`livestock_buyer`) and a persisted
  `AUCTION_SOLD` notice, and reads the shared buyer-standing authority for the bid spread.

The original 2026-12-29 audit verdict (below, retained as evidence) was **FAIL
(partially functional)**.

---

Audit verdict as originally derived on 2026-12-29 (retained as evidence):

**FAIL (partially functional).** A sealed-bid live-animal auction with an engine-derived
bid ladder is reachable through `manage_livestock action:"auction"`, and commission,
shrink and yardage do reduce the cash actually posted to the ledger. The second half of
the lens fails:

- **Reserve failure is unreachable through the public tool.** Caller-supplied
  `reserveCentsPerHead` is ignored (echoed in `ignoredArgs`), and the engine reserve is
  `round(base * 0.85)` while the seeded bid ladder sits in `[0.932, 1.068] × base`, so the
  reserve is met on every call. The `AUCTION_UNSOLD` branch at
  `src/farmbench/tools/livestock/registry-livestock-depth.ts:437` is dead in play.
- **An unsold auction records no loss.** The branch returns the input state unchanged
  (`return { state, code: 'AUCTION_UNSOLD', data: result }`), so no failed-sale fee, no
  ledger posting, no notice and no state marker survives. This contradicts the lens
  requirement and the machinery-auction precedent (`MACHINE_AUCTION_UNSOLD` posts a flat
  failed-sale fee once and marks the listing `not_sold`).
- **The outlet is not discoverable.** `auction` is absent from the provider-visible
  `manage_livestock` description, from `MANAGE_LIVESTOCK_ACTIONS`, from the observation,
  from `get_profit_levers`, and from the weight-class `outlets` list. The provider schema
  advertises `reserveCentsPerHead` as an input even though it is ignored.
- **`get_auction_quote` is a second price authority.** For the same seed-1 layer herd it
  quotes `referenceCentsPerHead: 120` while the live auction clears `538`, and it sets
  `enablingTool: 'cull_livestock'` instead of the auction action.

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-tool.md](02-tool.md)
- [03-bids.md](03-bids.md)
- [04-sale.md](04-sale.md)
- [05-constants.md](05-constants.md)
- [06-reserve-failure.md](06-reserve-failure.md)
- [07-probe.md](07-probe.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Summary of what works vs what is broken

| Stage | Outcome | Evidence class |
|---|---|---|
| 1 Orientation | **Broken** — auction not surfaced in observation, levers, tool description, action enum, or weight advice; quote misprices and points at `cull_livestock` | runtime-probed |
| 2 Tool | **Reachable but undisclosed** — `manage_livestock` → `manageLivestockDepth` → `action === 'auction'` works; description/schema omit it | runtime-probed |
| 3 Bids | **Works, two ladders** — `auctionBidsForState` (standing-scaled spread, 3 seeded draws) is the live ladder; `auctionBidsFromPrice` (fixed 0.16 spread) is only used by the read-only quote tool | runtime-probed |
| 4 Sale | **Works** — highest sealed bid wins; commission + yardage + shrink applied; cash +353 on a 538-cent lot | runtime-probed |
| 5 Constants | **Consumed** — `AUCTION_BASE_COMMISSION_BPS` 200, `AUCTION_RESERVE_FRACTION` 0.85, `AUCTION_SHRINK_PCT` 2.5, `AUCTION_YARDAGE_CENTS_PER_HEAD` 150 all reach the settlement; reserve/shrink are module-private | runtime-probed |
| 6 Reserve failure | **Broken** — unreachable through the tool; when reached in the engine it posts nothing and records no loss | runtime-probed |
| 7 Probe | **Mixed** — reserve-met sale changes cash and herd; reserve-failed probe is impossible through the public surface | runtime-probed |
| 8 Settlement | **Partially real** — cash and NAV move; no buyer-standing write, no receivable, no notice | runtime-probed (365-day tick probe blocked, see stage 8) |

## Method and evidence classes

- `runtime-probed`: executed through `createRun({ seed: '1' })` + `createSession` +
  `invokeTool('manage_livestock', …)` and read from the live `FarmState`.
- `source-verified`: read from the current tree at the line numbers cited below.
- Probe transcript: [07-probe.md](07-probe.md) and [verification.md](verification.md).
- `lat.md` docs consulted: `README.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`,
  `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/tool-plumbing.md`,
  `lat.md/tool-catalog.md`, `lat.md/tools.md`.

## Post-implementation summary

| Stage | Outcome after fixes |
|---|---|
| 1 Orientation | **Working** — auction enumerated in the tool schema/description, observation opportunities, profit levers, weight outlets and `get_herd_status`; quote prices the live authority |
| 2 Tool | **Exposed and routed** — `manage_livestock action:auction` advertised with `reserveBasis`; ring-owned fees echoed as ignored |
| 3 Bids | **Single ladder** — `auctionLotPricing` → `auctionBidsForState` used by both the ring and `get_auction_quote` |
| 4 Sale | **Works** — highest sealed bid, commission + yardage + shrink, balanced ledger, persisted `AUCTION_SOLD` notice |
| 5 Constants | **Consumed and exported** — all four auction constants live in `engine/livestock-processing.ts` |
| 6 Reserve failure | **Reachable and real** — `reserveBasis: 'premium'` misses, posts once-keyed failed-sale fee, notice and herd marker |
| 7 Probe | **Both branches pass** — reserve-met and reserve-failed auctions run through the public tool |
| 8 Settlement | **Real** — cash/NAV/ledger/standing/notice; 365-day tick still environment-limited (F-08) |
