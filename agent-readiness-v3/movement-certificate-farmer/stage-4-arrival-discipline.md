# Stage 4 — Arrival discipline

**Intended behavior.** `lat.md/livestock-systems#Welfare and husbandry` says `arrivalStandstill` blocks quick resale; `lat.md/tool-catalog#Field and animals` notes livestock mutation tools are advertised once a herd exists. A compliant mover buys stock, records the arrival, waits out the standstill, and only then sells — and should see the same clock enforced on every exit path.

**What works now.**

- `arrivalStandstill` (`src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill:856`) is correct and live: it filters `purchase` movements, finds the latest by `yearIndex * 365 + day`, and returns `STANDSTILL_BLOCK` with `daysRemaining = ARRIVAL_STANDSTILL_DAYS (6) - elapsed` while `elapsed < 6` (`:866-896`; `ARRIVAL_STANDSTILL_DAYS = 6` at `:841`). Starter herds with no purchase record are exempt (`:869-875`).
- The arrival is really recorded: seed-1 `buy_livestock species=sheep head=20` created H-002 and a `purchase` movement `MV-H-002-1` on day 1.
- The gate is enforced on the primary sale path: seed-1 `manage_livestock action=sell herdId=H-002 head=2` on the purchase day returned `STANDSTILL_BLOCK, daysRemaining: 6, reason: "arrival 0 days ago: standstill blocks the quick sale"`. The check lives at `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock:1250` and composes with quarantine (`:1265`) and withdrawal (`:1272`).
- `get_herd_status` publishes standstill status, and `get_livestock_movements` shows the `purchase` movement, so a mover can inspect the arrival record (Stage 1).

**What is broken or missing now.**

- The six-day arrival gate is **enforced on exactly one of four sale paths**. Only `sellLivestock` calls `arrivalStandstill` (`registry-livestock.ts:1250`). Seed-1 `cull_livestock herdId=H-002 headCount=2` on the same day-0 arrival returned **OK** with a 49,292-cent payout. `cull_livestock` calls only `saleGateForHerd` (withdrawal) at `src/farmbench/tools/registry/animal-care.ts:627-635`; `send_to_processing` checks `herdQuarantined` and withdrawal but not arrival (`src/farmbench/tools/registry/markets.ts:1398-1426`); `sell_product` checks `herdQuarantined` and withdrawal but not arrival (`src/farmbench/tools/livestock/registry-livestock-sales.ts:362-390`); `process_livestock` checks `herdQuarantined` and withdrawal but not arrival (`animal-care.ts:835-842`). A day-0 arrival can be culled, processed or sold through three ungated exits (MVC-2).
- `cull_livestock` is the worst hole: it bypasses **both** arrival standstill and disease quarantine. After a `high_path_ai` standstill on H-001, seed-1 `cull_livestock` still sold 2 head (254 cents payout) while `manage_livestock action=movement` and `send_to_processing` were blocked. Its declared phase is `M/A/E` (`animal-care.ts:583-586`) but no standstill check exists in the handler at all.
- `buy_livestock` does not state the resulting six-day block in its tool description (`src/farmbench/tools/livestock/livestock.ts:26-32`), so an agent cannot plan resale timing from the advertised surface (MVC-3 adjacent).
- The arrival clock is keyed only to `purchase` movements; internal `transfer`/`birth`/`sale` movements do not start a standstill. That matches the helper's contract, but a "pasture move" logged as `transfer` (the only logging action available, Stage 2) does not refresh the arrival clock — acceptable for realism, but it means the paperwork tool cannot express a genuine new arrival without `buy_livestock`.

**Exact fixes.**

1. Build one authoritative `herdSaleGate(herd, state, scope)` helper that returns `OK | STANDSTILL_BLOCK | QUARANTINE_BLOCK | WITHDRAWAL_*`, combining `arrivalStandstill(herd.movements, state.clock.yearIndex * 365 + state.clock.day)`, `herdQuarantined(herd)`, `checkLivestockSaleAllowed` and `saleGateForHerd`. Call it from `cull_livestock` (`animal-care.ts:627`), `process_livestock` (`animal-care.ts:835`), `sell_product` (`registry-livestock-sales.ts:362`), `send_to_processing` (`markets.ts:1398`) and `sellLivestock` (`registry-livestock.ts:1250`).
2. Add a regression test per path that buys stock, attempts same-day `cull`/`send_to_processing`/`sell_product` and asserts `STANDSTILL_BLOCK` with `daysRemaining: 6`.
3. Extend the `buy_livestock` description (`livestock.ts:30-32`) with the six-day resale block, and add `head`/`species` to its fallback schema entry so the arrival is explicit.
