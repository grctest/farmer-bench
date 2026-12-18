# Findings and fixes - contract default and appeal

Verdict: **NOT-READY**.

The default/appeal loop is not cosmetic - cash, receivables, NAV, the blacklist, buyer standing
and reputation all move - but the trigger is mis-attributed: the only writer of
`buyer_default:` is the seller's delivery shortfall, and the deferred-pay settlement later reads
it as the buyer's default. There is no independent buyer-nonpayment event, the 30-day collection
delay is inert, the appeal restores only part of what it claims, and a score-band blacklist has
no appeal path.

Evidence labels: **source-verified** (file#symbol + live-caller chain) and **runtime-probed**
(fixed seed `1`, Bun probes under `probes/` in this folder; no test suite was run).

---

## F1 [Critical] `buyer_default:` marker is written by the seller shortfall and read as a buyer default

- **Where:** writer `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`
  (`:1367-1377`); reader `marketing-contracts.ts:863-884`;
  key `marketing-contracts.ts#buyerDefaultKey` (`:151`).
- **Live-caller chain:** `src/farmbench/engine/market-system.ts#createMarketSystem` (`:548`)
  -> `settleDueForwardContracts` -> shortfall branch writes the marker -> later evening
  settlement sees it as `buyerDefaults` -> 50% haircut (`:881-884`), blacklist and -25 standing
  (`:979-987`), `recordDefaultReputation` (`:1037`).
- **Why broken:** a farm-caused delivery shortfall is priced as a buyer default. The buyer is
  blacklisted, loses 25 standing and 25-30 reputation, and the farm loses 50% of a receivable
  the buyer still owes.
- **Runtime evidence:** `/tmp/opencode/probe-default-appeal.ts` on a 30,000c receivable ->
  cash +15,000, `blacklistedBuyers: ['probe_elevator']`, standing 45, reputation 25/defaults 1.
- **Fix:** write `seller_shortfall:<contractId>` in the shortfall branch; reserve
  `buyer_default:<contractId>` for a real buyer-side payment failure.

## F2 [High] No buyer-nonpayment event exists

- **Where:** `marketing-contracts.ts:863-935` (deferred payment always settles at the payment day;
  the only risk input is the F1 marker); docs `lat.md/marketing-channels.md` claim no workflow
  writes the marker.
- **Why broken:** the documented buyer-default risk is not a stochastic or state-driven event;
  the agent cannot experience a buyer refusing to pay except through its own shortfall.
  The doc statement is also factually wrong in both directions (a workflow does write the
  marker; seller shortfalls do set it).
- **Evidence:** source-verified; grep for `buyer_default:` in `src/` finds exactly one writer
  (`marketing-contracts.ts:1373`).
- **Fix:** at `paymentDay + grace`, decide a buyer payment outcome from buyer standing/state
  (seeded, bounded), write the marker only then, and update the doc.

## F3 [High] Score-band blacklist is unappealable and its enabling tool is read-only

- **Where:** `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` (`:222-235`);
  appeal guard `src/farmbench/tools/registry/market-channels.ts:286-295`.
- **Live-caller chain:** two seller shortfalls on one buyer drive reputation 50 -> 0 and blended
  score below 15 (`reputation.ts#reputationBand`, `:93-100`), so `blacklistCause` is `band`; the
  block names `get_market_standing` (a read-only tool); the appeal only accepts persisted-list
  entries.
- **Runtime evidence:** `/tmp/opencode/probe-default-appeal-2.ts` with score 10:
  block `{ BUYER_SUSPENDED, get_market_standing }`, appeal -> `VALIDATION_ERROR
  { reason: 'buyer is not blacklisted' }`.
- **Why broken:** a permanent, broad sale lock (spot, elevator, processor, co-op, direct,
  delivery) with no in-run remedy, reachable without any buyer fault.
- **Fix:** accept band-caused appeals, or add a score-recovery action and point the block at it.

## F4 [High] The sales observation that carries default markers, blacklist and buyer terms is pruned to nothing

- **Where:** `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` (`:82-92`),
  `SALES_SLICE_CHAR_BUDGET = 900` (`:48`), `SALES_SLICE_PRUNE_ORDER` (`:51-69`);
  producer `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (`:1248`,
  `contracts` slice `:1902-1939`, `buyerTerms` `:2015-2035`).
- **Live-caller chain:** `src/farmbench/engine/observe.ts#buildObservation` (`:5338`).
- **Runtime evidence:** `/tmp/opencode/probe-default-appeal-4.ts`: opening slices are 6,674
  chars; all slices are pruned (`bounded keys undefined`). With a blacklist and a default
  marker, 7,224 chars are pruned to `['programHints']` - the `contracts` slice
  (`defaultMarkers`, `blacklistedBuyers`, `appealEvidenceReady`) never reaches the prompt.
- **Why broken:** the agent is documented to see default/reputation terms before selling, but
  the budget discards exactly those slices first.
- **Fix:** per-slice budgets or a much larger shared budget; move `contracts`/`buyerTerms` to the
  end of the prune order; or add a never-pruned default slice.

## F5 [High] Appeal does not restore cash and only partly restores standing; the notice overstates

- **Where:** `src/farmbench/tools/registry/market-channels.ts:333-434` (fee `:339-355`,
  standing `:356-359`, granted notice `:400-411`); `marketing-contracts.ts#restoreDefaultReputation`
  (`:195-225`), `APPEAL_REPUTATION_RESTORATION_POINTS = 30` (`:166`).
- **Why broken:** the default hit is -25 standing / -25 or -30 reputation; the appeal gives
  +10 standing / +30 reputation and no cash. The notice claims "buyer relationship, reputation
  and standing restored".
- **Runtime evidence:** `/tmp/opencode/probe-default-appeal.ts`: raw standing 70 -> 45 -> 55;
  reputation 50 -> 25 -> 55; cash -25,000 fee on top of the 15,000 haircut.
- **Fix:** persist and restore the exact applied hit, or document the penalty as permanent and
  reword the notice; decide explicitly whether the fee is refundable.

## F6 [Medium] The 30-day collection delay has no live effect

- **Where:** `marketing-contracts.ts#BUYER_DEFAULT_COLLECTION_DELAY_DAYS` (`:156`) and
  `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`:163`), used at `:940-967`;
  `marketing-contracts.ts#settleDueCollections` (`:323-371`).
- **Why broken:** `recoverableCents = haircut * 0 = 0`, so no `collection` item is ever booked,
  no `COLLECTION_PENDING` notice fires, and the `COLLECTION_RECEIVED` path is unreachable from a
  default. Cash lands on the payment day, not 30 days later.
- **Runtime evidence:** probe 1 notices `[BUYER_DEFAULT, BUYER_DEFAULT_WRITE_OFF]`;
  probe 2 shows a hand-booked collection does settle (`cash delta 5000`).
- **Fix:** calibrate a positive recovery share, or remove the delay/collection machinery and
  document the permanent haircut.

## F7 [Medium] Appeal evidence is global, not scoped to the appealed buyer

- **Where:** `marketing-contracts.ts#appealEvidenceSatisfied` (`:174-189`) checks any
  `buyer_default:` marker in `programsState.applications`.
- **Runtime evidence:** `/tmp/opencode/probe-default-appeal.ts`: buyer `probe_elevator_2` (no
  default of its own) was granted an appeal citing `C-PROBE1`'s marker.
- **Fix:** resolve the marker against the appealed buyer's contracts (the same set
  `clearBuyerDefaultMarkers` uses).

## F8 [Medium] Elevator reputation default is write-only due to alias asymmetry

- **Where:** `buyer-standing.ts#standingKeyForBuyer` (`:62-79`) maps `spot_elevator` ->
  `elevator`; `reputation.ts#getCounterpartyReputation` (`:136-147`) has no alias resolution;
  default writers pass the raw buyer (`marketing-contracts.ts:1037`, `:1407`), while
  `buyer-standing.ts#recordBuyerSale` (`:243-252`) writes the canonical key.
- **Runtime evidence:** `/tmp/opencode/probe-alias.ts`: default written to
  `counterparties['spot_elevator']` (score 25) while `getBuyerStanding('spot_elevator')` reports
  `reputationScore 50` from `counterparties['elevator']`.
- **Fix:** resolve the standing key in every reputation write and read.

## F9 [Medium] Seller shortfall is charged to the buyer's standing and reputation; published default fields are discarded

- **Where:** `marketing-contracts.ts:1380-1411`; `src/farmbench/engine/transaction-friction.ts#forwardDefaultOutcome`
  (`:209-234`).
- **Why broken:** the farm fails to deliver, yet `counterpartyStanding[contract.buyer]` and
  `recordDefaultReputation(contract.buyer, ...)` are reduced, lowering the farm's own future price
  with that buyer. `ForwardDefaultOutcome.blacklisted` and `salesLiened` have no consumer in the
  live path (the lien is created separately).
- **Evidence:** source-verified live-caller chain.
- **Fix:** use a seller-relationship record (or the farm's own standing) for the hit; consume or
  remove the unused outcome fields.

## F10 [Low] `settleDueCollections` is gated behind the existence of a contract array

- **Where:** `marketing-contracts.ts#settleDueForwardContracts` early return `:837-839`;
  `settleDueCollections` call `:1040`.
- **Runtime evidence:** `/tmp/opencode/probe-default-appeal-2.ts`: a 5,000c collection item stays
  pending with no contract (`cash delta 0`), and settles once a contract exists (`cash delta 5000`).
- **Fix:** move the collection pass before the early return or into its own scheduled pass.

## F11 [Low] Appeal outcome is a literal and `reviewDraw` is unused

- **Where:** `market-channels.ts:319-333` (`const granted = true`, seeded `draw` echoed only).
- **Why broken:** a published pseudo-random review field implies a decision that does not exist.
- **Fix:** derive `granted` from evidence/draw, or delete the draw and the `reviewDraw` field.

## F12 [Low] Terminal deferred-sale clawback is not wired to receivables

- **Where:** `src/farmbench/engine/scoring.ts#terminalNavAssessment` (`:1657-1678`) and
  `src/farmbench/season/attempt.ts` (`:176`, `:210`, `config.deferredSaleExposureCents ?? 0`).
- **Why broken:** no producer derives the exposure from open deferred-pay receivables, so the 20%
  settlement-risk haircut applies only when an operator supplies it.
- **Fix:** derive the exposure from `market.contracts` receivables in attempt execution.

## F13 [Low] Appeal deadline points at the wrong notice, and the blacklisting notice has no deadline

- **Where:** `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines` (`:251-320`), served
  by `get_upcoming_obligations` (`:1177-1178`): a `contract_appeal` deadline is added for
  `CONTRACT_DEFAULT` notices (the seller-shortfall notice, which does not blacklist), while the
  `BUYER_DEFAULT` notice (`marketing-contracts.ts:990-999`) that blacklists has no deadline.
- **Why broken:** the deadline names `appeal_contract_default`, which normally refuses because the
  buyer is not on the persisted list at that point (`market-channels.ts:286-295`).
- **Fix:** emit the appeal deadline on `BUYER_DEFAULT`, and give `CONTRACT_DEFAULT` a seller-side
  remedy.

## F14 [Low] Reputation restoration decrements a counter shared with loan defaults

- **Where:** `marketing-contracts.ts#restoreDefaultReputation` (`:195-225`) checks/edits
  `record.defaults`; `src/farmbench/engine/credit.ts#recordLoanDefaultConsequences` (`:667-677`)
  increments the same counter through `recordDefaultReputation`.
- **Why broken:** a contract appeal can erase a loan default's reputation debt (and restore +30
  for it) if the lender counterparty has no newer record.
- **Fix:** key defaults by domain and restore only the contract-owned hit.

---

## Verified working

- **source-verified** `BUYER_DEFAULT_HAIRCUT_PCT` drives the posted amount; the ledger entry
  balances (cash + marketing debit = receivable credit) and the contract is updated
  (`marketing-contracts.ts:881-935`).
- **runtime-probed** The haircut, blacklist, standing and reputation writes all occur when the
  marker is present (probe 1).
- **runtime-probed** `appeal_contract_default` clears the persisted blacklist and the buyer's
  markers, and moves standing/reputation (probe 1).
- **runtime-probed** `settleDueCollections` posts real cash and a `COLLECTION_RECEIVED` notice for
  a due collection item (probe 2).
- **runtime-probed** Caller-supplied contract prices are rejected:
  `sign_marketing_contract({ priceCents: 9999 })` -> `VALIDATION_ERROR` "prices are engine-set"
  (probe 2); `signForwardContract` also clamps floors/basis into `FORWARD_TERM_BANDS` and echoes
  ignored args (`marketing-contracts.ts:560-609`).
- **source-verified** Spot/direct/elevator/processor/co-op/delivery outlets enforce the blacklist
  through one `buyerStandingBlock` (Stage 4 chain).
