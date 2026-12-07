# Findings and fixes — live animal auction farmer

Ranked Critical / High / Medium / Low. No Critical or High findings. Runtime was not probed.

---

## F43-1 (Medium) — The agent cannot set a reserve; `reserveCentsPerHead` is ignored

- **Evidence class:** source-verified
- **Exact location:** `manageLivestockDepth` auction branch, `src/farmbench/tools/livestock/registry-livestock-depth.ts:384-390` (`auctionIgnoredArgs` includes `reserveCentsPerHead`) and :409-411 (reserve is always `welfareAdjustedAuctionBaseCentsPerHead * AUCTION_RESERVE_FRACTION`).
- **Why it matters:** the prompt persona sets a reserve, and reserve choice is the central decision in a sealed-bid auction. The tool silently discards it (echoed as `ignoredArgs`), so the advertised capability is not real and the agent cannot protect a price floor.
- **Exact fix:** accept a caller reserve, clamp it to a published band (e.g. 0.5×–1.5× the engine base), never allow it to exceed the engine base by more than the band, and report the applied value. Keep `commissionBps`/`shrinkPct`/`yardageCentsPerHead`/`bidSpreadFraction` ignored.
- **Positive regression:** pass a reserve within the band; assert `appliedReserveCentsPerHead` equals it and a bid below it yields `AUCTION_UNSOLD`.
- **Negative regression:** pass a reserve above the band; assert it is clamped (or rejected) and echoed in `ignoredArgs`, and that the cash/head outcome is unchanged from the clamped value.

---

## F43-2 (Medium) — A below-reserve auction records no loss

- **Evidence class:** source-verified
- **Exact location:** `auctionSale` failure returns at `src/farmbench/engine/livestock-processing.ts:728-746`; the tool returns `AUCTION_UNSOLD` with untouched state at `src/farmbench/tools/livestock/registry-livestock-depth.ts:421-427`.
- **Why it matters:** the prompt's lens requires reserve failure to record a real unsold loss. Currently there is no yardage, no listing fee, no ledger entry and no buyer-standing effect, so a failed auction is economically identical to never trying. That is also exploitable in the reverse direction: the agent learns nothing and pays nothing for a failed attempt.
- **Exact fix:** on `RESERVE_NOT_MET`/`NO_BIDS`, post the ring yardage (and any published listing fee) to `losses`/`cash` once, and apply a small buyer-standing/consignment penalty keyed to the attempt. Return the posted amount in `AUCTION_UNSOLD` data.
- **Positive regression:** a reserve-failed auction posts exactly the yardage/listing fee and leaves the herd intact.
- **Negative regression:** a reserve-met auction does not double-charge the unsold fee, and two failures post two separate fees (or one per attempt) without replay.

---

## F43-3 (Low) — `auctionBidsFromPrice` is published with no live caller

- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/livestock-processing.ts:1178-1185`; the live outlet calls `auctionBidsForState` at `src/farmbench/tools/livestock/registry-livestock-depth.ts:403`.
- **Why it matters:** the brief treats a published helper with no caller as a defect. A reader following the prompt's citation may believe the fixed-spread ladder is what runs, when the live path uses the standing-derived spread.
- **Exact fix:** either delete `auctionBidsFromPrice` or have it delegate to `auctionBidsForState` with a default state; update the prompt/doc citation.
- **Positive regression:** the live auction's `appliedBidSpreadFraction` equals `auctionSpreadFractionForState(state)`, not the flat 0.16.
- **Negative regression:** no second ladder can be reached by any caller-supplied spread.

---

## F43-4 (Low) — `AUCTION_RESERVE_FRACTION` is private and not observable

- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/tools/livestock/registry-livestock-depth.ts:88` (module-private const) used at :410.
- **Why it matters:** the prompt asks whether the reserve fraction is consumed (it is) but an agent has no way to learn the effective reserve or guidance before selling. It is also not in `lat.md` as a published band.
- **Exact fix:** export it from the engine, surface `reserveCentsPerHead` and `reserveFraction` in the auction result and in an observation/alert, and cite it in [[lat.md/livestock-systems]].
- **Positive regression:** the result reports the reserve actually used and it equals base × fraction.
- **Negative regression:** a caller cannot change the fraction.

---

## F43-5 (Low) — Exported action list omits `auction` and has no consumer

- **Evidence class:** source-verified
- **Exact location:** `MANAGE_LIVESTOCK_ACTIONS` at `src/farmbench/tools/livestock/registry-livestock.ts:3361-3392`; no other `src` reference (searched `src/farmbench/tools`).
- **Why it matters:** `manageLivestockDepth` handles `auction` (registry-livestock-depth.ts:267), but the exported enum does not list it and nothing consumes the enum. Discoverability of the auction action therefore depends on free-form action text, and the constant is dead advertising.
- **Exact fix:** add `'auction'` (and `'processor_delivery'`, `'growth'`, `'genetics'` if handled) to the list and either consume it in the `manage_livestock` schema/description or remove it.
- **Positive regression:** the tool description/action enum includes `auction` and the dispatcher accepts it.
- **Negative regression:** an unknown action still returns `VALIDATION_ERROR`.
