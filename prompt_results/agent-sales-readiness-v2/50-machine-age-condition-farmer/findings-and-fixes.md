# Findings and fixes

Severity-ranked findings from the machine-age-condition audit. Each finding cites a file/symbol live-caller chain or a fixed-seed (`seed 1`) dispatcher probe. Probes ran inline through `src/farmbench/runner/dispatcher.ts#invokeTool`; no test suite was run and no files were written outside this folder.

| Id | Severity | Finding |
|---|---|---|
| F1 | High | Auction outlet realises far above the machinery NAV mark, so liquidating equipment raises NAV |
| F2 | Medium | The same machine is quoted differently by `get_machinery_status`, `sell_machine` and the observation auction preview |
| F3 | Medium | Repair is NAV-negative at dealer prices for a typical machine, and the reported net NAV omits the parts leg |
| F4 | Medium | A new machine's NAV drops about 25% on the first wear write |
| F5 | Medium | A failed auction listing is invisible and cannot be withdrawn; the machine cannot be relisted elsewhere |
| F6 | Medium | The committed machinery reference artifact predates the code and no repair-year artifact exists |
| F7 | Low | The forced machinery basis applies a second 25% haircut to an already-haircut resale quote; the basis label says `basis` |
| F8 | Low | Seed-varied openings write condition and hours without recomputing resale |
| F9 | Low | `applyMachineWear` recomputes resale with pre-increment engine hours |
| F10 | Low | Passive observation omits engine hours and full-condition value; sales slices cap machinery at four rows in a 900-char budget |
| F11 | Low | `sell_machine` allows a sale while the machine is out of service for a pending repair |
| F12 | Info | Machinery sales move no buyer standing and create no receivable - documented design, not a defect |

---

## F1 - High - Auction realises above the NAV mark

**Evidence**
- `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` (`machinery.ts:1954-2010`) prices `book * condition/100 * hoursFactor * ageFactor * noise`, with no resale haircut. Live caller: `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction` (`machinery-auction.ts:214`).
- `src/farmbench/engine/scoring.ts#collectRawSums` (`scoring.ts:780-783`) sums `machine.resaleValueCents`, which `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (`machinery.ts:580-595`) produces after `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (`machinery.ts:1897`) and the appraisal wear/aging caps.
- **Probe P1** (`runSalesMechanicScenario('machinery_resale_auction','1')`, seed 1): opening NAV 22,465,978c, terminal 23,018,722c, profit **+552,744c**, cash +891,352c. One `list_machine_auction` + one `settle_machine_auction` raised NAV by about 553k while the machine's carried resale was 337,500c (P2 readout for `utility_tractor_75`, the first machine).

**Impact:** an agent scored on terminal NAV is rewarded for auctioning the opening fleet instead of farming it. The exploit bot suite does not appear to cover this outlet-vs-mark gap (`src/farmbench/validity/exploits.ts#EXPLOIT_BOT_IDS` includes `machineFlipBot`, which models dealer margin/tax/haircut, not auction versus NAV).

**Fix**
- In `src/farmbench/engine/machinery.ts`, make `auctionRealisedGrossCents` and `realisticResaleValueCents` share one depreciation/haircut stack (or publish an explicit `AUCTION_CHANNEL_PREMIUM_PCT` with a stated reason and apply it to both the preview and NAV).
- If the auction premium is intended, stop scoring the pre-sale mark lower than the realisable mark: set `FORCED_LIQUIDATION_HAIRCUTS.machinery` from the measured outlet ratio in `src/farmbench/engine/scoring.ts`, or price the bucket from the auction mark.
- Add an exploit bot that auctions the fleet and asserts `MARGIN_RULE_MAX_PROFIT_CENTS`.

---

## F2 - Medium - The same machine is quoted differently

**Evidence**
- `get_machinery_status`: `saleQuoteCents: machineSaleQuoteCents(machine)` (`src/farmbench/tools/registry/machinery.ts:816`) - no clock, so hours-proxy age.
- `sell_machine`: `machineSaleQuoteCents(machine, state.clock)` (`machinery.ts:1522`) - calendar age when stamped.
- Observation auction preview: `bookCents: machineBookValueCents(machine)`, no acquisition fields, and seeded by `energyWeatherSeedForState` (`src/farmbench/engine/observe-views.ts:1501,1507-1518`), while `get_auction_quote` (`src/farmbench/tools/registry/quotes.ts:553-574`) and settlement (`machinery-auction.ts:208-229`) use `fullConditionValueCents`, acquisition fields and the context run seed.
- Shop repair quote uses `fullConditionValueCents` (`src/farmbench/engine/shop.ts:344-347`) while `repair_machine` charges from condition-scaled resale (`machinery.ts:1062-1072`).

**Impact:** the agent plans a sale on a number the settlement will not pay, and cannot compare the two repair channels honestly.

**Fix:** one quote builder per asset family. Route the status field, the observation preview and the auction tools through a single `machineAuctionQuoteInput(machine, clock)` in `src/farmbench/engine/machinery.ts`, and either merge the shop/direct repair quotes or publish both side by side with an explicit `quoteBasis`.

---

## F3 - Medium - Repair is NAV-negative at dealer prices; net NAV omits parts

**Evidence**
- `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` (`machinery.ts:1062-1072`) prices from `resaleValueAtCondition` (condition only), while `#repairValueGainCents` (`1078-1091`) prices the NAV gain with hours, age and the 25% haircut.
- **Probe P2** (seed 1, `utility_tractor_75`, condition 65, 3,200 h, dealer, `conditionGain: 20`): charged 360,000c, `valueGainCents` 103,846c, `netNavCents` **-256,154c**. Resale 337,500 -> 441,346.
- `repairNetNavCents` (`machinery.ts:1094-1102`) subtracts only `costCents = quote.labourCents` (`machinery-repair.ts:320`), but the ledger debits `repairs` by `partsCents + labourCents` and credits `inventory` by `partsCents` (`machinery-repair.ts:419-438`).

**Impact:** the persona's core action - repair to raise value - destroys NAV above condition ~18.75 (dealer) / 37.5 (yard) for this machine. Agents that trust the docs' "NAV-consistent" claim will bleed score.

**Fix:** in `src/farmbench/tools/registry/machinery-repair.ts`, include `quote.partsCents` in the net figure or rename it `netCashNavCents`; publish `breakEvenCondition` from the same formula; consider pricing the repair from the NAV basis it writes (or explicitly document the wholesale spread).

---

## F4 - Medium - New-machine NAV cliff

**Evidence**
- `buy_machine` writes `resaleValueCents: costCents` for new units (`src/farmbench/tools/registry/machinery.ts:1178-1196`), so NAV equals purchase cost.
- The first `applyMachineWear` (`src/farmbench/engine/machinery.ts:265-295`) calls `withRecomputedResale`, which applies `appraisalResaleCents` including `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25 (`transaction-friction.ts:122-137`). Even with zero hours and age, appraisal resale is 75% of the condition-scaled value.

**Impact:** one hour of work drops a new machine's NAV by about 25%; keeping kit unused is NAV-superior to using it. That distorts every machinery decision.

**Fix:** stamp new machines through `realisticResaleValueCents` at purchase in `src/farmbench/tools/registry/machinery.ts` (accepting the dealer-margin drop up front), or add a documented `holdingBasis: 'cost'` that persists until a condition threshold, and cover it with a state invariant.

---

## F5 - Medium - Auction dead end

**Evidence**
- Observation filters `status === 'open'` only (`src/farmbench/engine/observe-views.ts:1492-1495`), so a `not_sold` listing vanishes.
- `list_machine_auction` returns `ALREADY_LISTED` for an existing `open`/`relisted`/`not_sold` row (`src/farmbench/tools/registry/machinery-auction.ts:64-77`).
- `closeMachineAuctionListings` only runs when the machine leaves the fleet (`machinery-auction.ts:522-541`, `src/farmbench/tools/registry/machinery.ts:1584`); there is no withdraw tool in `auctionToolEntries` (`machinery-auction.ts:27-513`).

**Impact:** after a failed reserve the agent must relist (and risk another failure) or sell the machine; it cannot reclaim it, and it cannot see the listing without remembering the id.

**Fix:** add `withdraw_machine_auction` to `auctionToolEntries`, and include `open`/`relisted`/`not_sold` rows in the observation slice with `enablingTool: 'relist_machine_auction'` or `'withdraw_machine_auction'` per status.

---

## F6 - Medium - Stale committed evidence

**Evidence**
- `docs/reference/scripted-year-baseline.json` `machinery_resale_auction`: profit -906,831c, opening NAV 35,110,638c.
- **Probe P1** on current code: profit +552,744c, opening NAV 22,465,978c.
- File mtimes: baseline 2026-11-30, `src/farmbench/engine/scenario.ts` 2026-12-15, `src/farmbench/engine/machinery.ts` 2026-12-17. The artifact's implied machine carrying value is `891,352 - (-906,831) = 1,798,183c`, near the catalog anchor, not the current `withRecomputedResale` mark of 337,500c.

**Impact:** the only committed fixed-seed machinery evidence no longer describes the code; any audit or release citing it is citing history. `bun run reference:check` has not been reconciled.

**Fix:** regenerate via `bun run reference:year` and commit; add a `machinery_repair_resale` entry to `SALES_MECHANIC_SCENARIOS` in `src/farmbench/runner/scripted.ts:47-60` covering repair then sale; stamp the generating engine build hash in the baseline header.

---

## F7 - Low - Forced machinery basis double-haircuts

**Evidence:** `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS.machinery = 0.75` (`scoring.ts:1056`) applied in `#assembleNav` (`893`) to `resaleValueCents`, which already carries the 25% used-sale haircut (`machinery.ts:1897`). `NAV_BUCKET_BASES.machinery = 'basis'` (`scoring.ts:125`).

**Fix:** either set the forced machinery factor to 1 because the stored mark is already a distressed outlet quote, or re-price the bucket from `fullConditionValueCents` and apply 0.75 exactly once; correct the basis label.

---

## F8 - Low - Varied openings bypass the resale authority

**Evidence:** `src/farmbench/engine/state/opening-scenarios.ts:117-124` multiplies `condition` and adds to `engineHours` while spreading `...machine`, leaving `resaleValueCents` and `fullConditionValueCents` stale. `loadOpeningScenario` has no caller in `src/` (public/tests only).

**Fix:** compute the new hours first, then `withRecomputedResale(machine, newCondition, clock)`; add an invariant that resale equals the engine quote for the stamped condition.

---

## F9 - Low - Wear uses pre-increment hours

**Evidence:** `src/farmbench/engine/machinery.ts#applyMachineWear` (`machinery.ts:280-285`) calls `withRecomputedResale(machine, condition)` before returning `engineHours: machine.engineHours + hours`.

**Fix:** build the hour-updated machine first, then recompute resale from it.

---

## F10 - Low - Observation gaps

**Evidence:** `src/farmbench/engine/observe.ts#buildObservation` machinery rows (`observe.ts:3119-3131`) have condition but no `engineHours`/`fullConditionValueCents`; `SALES_SLICE_LIMIT = 4` and `SALES_SLICE_CHAR_BUDGET = 900` (`src/farmbench/engine/observe-views-slices.ts:41,48`), with `assetSales` fifth in the prune order (`51-69`).

**Fix:** include hours, age and full-condition value in the machinery observation row; give machinery its own bounded slice or raise the limit.

---

## F11 - Low - Sale during pending repair

**Evidence:** **Probe P2** repaired `utility_tractor_75`, which set `outOfService: true` and a future `readyTick` (`machinery-repair.ts:369-388`), then `sell_machine` returned `OK` in the same session. `sell_machine` (`machinery.ts:1466-1519`) checks lease, lien and work orders only.

**Fix:** refuse with `MACHINE_OUT_OF_SERVICE` and `enablingTool: 'get_machinery_status'`, or settle/cancel the pending shop job on sale.

---

## F12 - Info - Standing-neutral, cash-only

**Evidence:** `src/farmbench/engine/reputation.ts#COUNTERPARTY` has no dealer entry, and `src/farmbench/tools/registry/machinery-auction.ts` never touches reputation. Machinery settlement posts cash and equipment gain/loss only (`machinery-auction.ts:301-347`).

This matches `lat.md/machinery-labor.md#Acquisition and auctions`; it is recorded so the "buyer standing" branch of the audit question is answered rather than left ambiguous.
