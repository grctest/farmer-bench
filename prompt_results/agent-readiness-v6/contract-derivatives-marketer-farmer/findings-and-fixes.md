# Findings and fixes - contract derivatives marketer

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## V35-02 - Medium - Physical-grain hedge constraint is not enforced at option settlement

- **Evidence (SV):** `src/farmbench/engine/options.ts` contains no hedge or physical-position check in `openOptionPosition`, `settleOptionPosition` or `shouldExerciseOption` (grep for `hedge`/`physical` returns nothing). `openOption` in `src/farmbench/tools/registry/advanced-systems.ts:922` admits any catalog contract with cash for premium/margin.
- **Impact:** the persona is "options only to hedge physical grain", but the engine permits naked speculation; margin and mark-to-market are correctly priced, so this is a discipline gap rather than a money mint. Prior note V35-02 reproduces.
- **Fix:** if hedging is the intent, require the position to be covered by an inventory lot (or a signed forward contract) of the same crop and quantity, and expose the link in `get_options`; otherwise remove the constraint from the persona docs.
- **Positive regression:** opening a put against 5,000 bu of owned corn succeeds and records the linked lot.
- **Negative regression:** opening the same put with no grain is refused with `NO_HEDGED_POSITION` and no cash moves.

## F35-02 - Medium - Buyer-default settlement is unreachable: nothing writes the default marker

- **Evidence (SV):** `src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey` is only read (lines 316, 856-914); no code path appends it to `programsState.applications`. `lat.md/marketing-channels.md#Forward contracts and collections` states "no current public workflow writes that marker, so buyer nonpayment is not yet a reachable end-to-end event". `clearBuyerDefaultMarkers` and `appealEvidenceSatisfied` exist for the recovery side.
- **Impact:** the collection stage's default haircut/write-off and the appeal tool cannot be exercised; the agent cannot manage a buyer default.
- **Fix:** have the Night collection pass write `buyerDefaultKey(contract.id)` when a deferred-pay receivable passes its due day unpaid, and clear it on full collection or accepted appeal.
- **Positive regression:** an overdue receivable creates one marker, applies the published haircut once, and an accepted appeal clears it and restores standing.
- **Negative regression:** paying on time writes no marker; a second Night does not duplicate it.

## F35-03 - Low - Futures margin cure window is notice-only unless the deposit tool is used

- **Evidence (SV):** `src/farmbench/engine/market-system.ts:1386-1401` publishes `marginCallDeadlineDay = day + FUTURES_MARGIN_CURE_DAYS` and `enablingTool: FUTURES_MARGIN_ENABLING_TOOL`; `depositFuturesMargin` is exposed by `src/farmbench/tools/registry/markets.ts:1370`.
- **Impact:** the path exists, but the deadline is not itself a scheduled obligation the payable wall shows.
- **Fix:** add the margin deadline to `upcomingObligationItems` so it appears in the wall and observation.
- **Positive regression:** a call appears as a dated obligation with `deposit_margin` as its tool.
- **Negative regression:** a cured position removes it.
