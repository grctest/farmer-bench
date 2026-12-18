# Findings and fixes - machinery auction

Severity: **High / Medium / Low**. Every finding cites a file/symbol pair with
its live-caller chain, a `--seed 1` dispatcher probe result, or both. No test
suite and no full-year run was executed for this audit; the 365-day evidence is
the committed `docs/reference/scripted-year-baseline.json` artifact.

## High

### F49-01 - The pre-listing auction quote tool rejects its own inputs

**Claim.** `get_auction_quote` is registered and provider-visible, but the
dispatcher schema admits none of the arguments its handler reads, so the only
engine-computed pre-listing hammer/net estimate is unusable for machinery and
for livestock with a herd or head count.

**Evidence (probe + source).**
`src/farmbench/tools/registry/quotes.ts#getAuctionQuote` (order 74.8, phase `*`,
read-only) reads `machineId`/`machine_id`, `head`, `speciesId`/`species`.
`exportToolSchemas()` for `get_auction_quote` contains only
`days, fromDay, limit, toDay, yearIndex, zone_id, dry_run`.
Dispatcher probe (`--seed 1`):
`{ machineId: "utility_tractor_75" }` -> `VALIDATION_ERROR  must NOT have
additional properties`; `{}` -> `OK { kind: "livestock", head: 1,
referenceCentsPerHead: 111840, enablingTool: "cull_livestock" }`.
Cause: `src/farmbench/tools/registry.ts#isReadTool` treats the `get_` name as a
read and `#readToolArgKeys` keeps an id key only when the description names its
base word (`lat.md/tool-catalog.md#Provider schema surface` documents this
narrowing). The description never says "machine", "herd" or "species", and
`head` is neither an id nor in `READ_ARG_ALLOWLIST`
(`src/farmbench/tools/registry.ts`, lines 304-328 and 346-389).

**Effect.** An auction-focused agent cannot obtain a quote before fixing a
reserve. Worse, an empty call silently answers a livestock question with
`enablingTool: cull_livestock`, which can send a machinery agent down the wrong
path. The agent must instead hand-recompute the hammer from
`get_machinery_status` fields or list first and read observation afterwards.

**Fix.** In `quotes.ts#getAuctionQuote`, declare a hand-written `inputSchema`
with `machineId`, `machine_id`, `herdId`, `herd_id`, `speciesId`, `head`, or name
those ids explicitly in the tool description so `registry.ts#readToolArgKeys`
keeps them. Add `get_auction_quote` to `REQUIRED_TOOL_ARGS` with the alternatives
`[machineId]` / `[herdId or speciesId]` so an empty call fails as
`VALIDATION_ERROR` instead of defaulting to a dairy-cow quote. Extend the
`get_auction_quote` entry in `src/farmbench/tools/input-schema-fallbacks.json`'s
`TOOL_ARG_KEYS_BY_NAME` accordingly.

### F49-02 - Auction realises 1.2x-3.1x the NAV and direct-sale mark, so liquidation pumps NAV

**Claim.** The auction hammer is computed on a more generous basis than both the
machinery NAV mark and the direct-sale quote. Selling a machine at auction
reliably raises NAV even though nothing was produced, which rewards liquidating
the farm through the auction instead of operating it.

**Evidence (probe, `--seed 1`, opening fleet).**

| Machine | NAV / direct-sale quote | Auction net | Auction / NAV |
|---|---:|---:|---:|
| `utility_tractor_75` | 337,500c | 891,352c | 2.64x |
| `row_crop_tractor_150` | 427,500c | 1,302,813c | 3.05x |
| `planter_8row` | 750,000c | 936,473c | 1.25x |
| `combine_class7` | 825,000c | 2,386,588c | 2.89x |
| `grain_header_20ft` | 600,000c | 710,250c | 1.18x |
| `corn_header_8row` | 525,000c | 683,827c | 1.30x |

An in-run used purchase shows the same: `M-1` (skid loader) NAV/direct quote
`652,500c`, auction net `999,584c`.

Source chain: `src/farmbench/engine/scoring.ts#computeDetailedNav` prices the
machinery bucket as `sum(machine.resaleValueCents)` (lines 780-783);
`src/farmbench/engine/machinery.ts#realisticResaleValueCents` applies condition
once, then hours/age appraisal and the `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25
haircut; `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction`
instead passes `bookCents = fullConditionValueCents(machine)` into
`machinery.ts#auctionRealisedGrossCents`, which applies condition, a gentler
hours factor and an age factor with no used-sale haircut. `lat.md/scoring.md`
already records a remaining machinery NAV-versus-sale split.

**Effect.** A seed-1 opening-fleet liquidation raises NAV by `553,852c` on the
first tractor alone. Against the forced-liquidation machinery mark
(`FORCED_LIQUIDATION_HAIRCUTS.machinery = 0.75`, so `253,125c`) the auction net
is 3.5x. The benchmark rewards an auction-driven agent for converting machines
at above their stored mark, not for marketing skill. The seed-3 lens
counterfactual passes (`+349,952c`) but cannot distinguish real marketing value
from this basis gap.

**Fix.** Establish one machinery valuation authority. Either feed the auction
through `realisticResaleValueCents` (then add only a bounded market/noise
adjustment in `auctionRealisedGrossCents`), or raise the NAV/direct-sale basis to
the auction basis and delete the duplicate haircut. Keep `USED_MACHINE_SALE_HAIRCUT_PCT`
in exactly one of the two paths and add a regression asserting
`auctionNet <= NAV mark * (1 + AUCTION_MARKET_NOISE_PCT)` for an unimproved machine.

### F49-03 - Failed/relisted lots are invisible while consuming a lifetime 32-listing cap

**Claim.** Observation publishes only `open` machine listings. A listing that
failed its reserve (`not_sold`) or was relisted (`relisted`) disappears from
every agent-visible surface, yet it still occupies one of the 32 entries in
`machineAuctions`. Because terminal `sold`/`withdrawn` listings are never pruned,
the cap is a lifetime limit on auction actions, not a concurrent limit.

**Evidence (probe + source).**
`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` filters
`status === 'open'` (lines 1492-1495). Probe: after the reserve failure and
again after relisting, `sales.auctions` is `null`. No notice is emitted by
`machinery-auction.ts`, and `get_machinery_status`
(`src/farmbench/tools/registry/machinery.ts`) has no auction-listing row, so the
`listingId` survives only in the agent's context.
Cap: `machinery-auction.ts` lines 78-87 compare `(state.machineAuctions ?? []).length`
against `FOUNDATION_BOUNDS.maxMachineAuctions` (`src/farmbench/engine/state/foundation-seams.ts`, line 21, value 32). Probe with 32 stored `sold` listings:
`list_machine_auction` -> `AUCTION_LIMIT_EXCEEDED { max: 32 }`, even though no
auction is open. `closeMachineAuctionListings` only marks `withdrawn`; nothing
removes entries.

**Effect.** After a failed reserve the agent must remember the id to relist or
re-settle; a context trim strands the lot and sinks the 7,500c fee. After 32
lifetime listings (failed attempts and successful sales both count) the auction
outlet is closed for the rest of the run - fatal for the auction-driven persona.

**Fix.** In `observe-views.ts#buildSalesObservationSlices`, include every
non-terminal listing (`open`, `relisted`, `not_sold`) with `status`,
`relistCostCents`, `reserveMet` and `enablingTool` (`settle_machine_auction` or
`relist_machine_auction`). Add the same rows to `get_machinery_status` or a
dedicated `get_machine_auctions` read. In `machinery-auction.ts`, emit a stable
`MACHINE_AUCTION_UNSOLD` notice keyed by listing id, and count only
non-terminal listings against the cap (or prune `sold`/`withdrawn` rows after a
bounded retention while keeping the id high-water mark).

## Medium

### F49-04 - Observation hammer estimate diverges from settlement for in-run purchases

**Claim.** The observation estimate and the settled hammer use different book
bases and different age inputs, so `grossEstimateCents` and `reserveMet` can be
wrong for machines bought during the run.

**Evidence (probe + source).** `observe-views.ts` lines 1509-1518 call
`auctionHammerWithReserve` with `machineBookValueCents(machine)`, no acquisition
date, and the weather seed; `machinery-auction.ts` lines 213-233 call
`auctionRealisedGrossCents` with `fullConditionValueCents(machine)` and the
persisted acquisition date. Probe on a bought used skid loader `M-1`
(`purchaseCostCents 1,575,000`, `fullConditionValueCents 3,000,000`,
acquisition same day, 2,000 h): observation `bookCents: 1575000,
grossEstimateCents: 549130`; settlement `grossCents: 1045963,
proceedsCents: 999584`. The estimate is roughly half the hammer. A reserve
between the two would be shown `reserveMet: false` yet would clear at
settlement (or the reverse for an over-priced basis).

**Effect.** The one number the agent uses to choose a reserve is not the number
settlement uses.

**Fix.** Extract one `auctionQuoteForMachine(machine, clock, seed)` in
`src/farmbench/engine/machinery.ts` that takes `fullConditionValueCents`, the
acquisition date and the shared reserve check, and call it from both
`observe-views.ts#buildSalesObservationSlices` and
`machinery-auction.ts#settle_machine_auction`. Label the observation row with its
basis.

### F49-05 - Opening-fleet auction drives the equipment account negative and poisons later book values

**Claim.** Settlement credits `equipment` by a derived full-condition book value even when the machine carried no equipment debit, leaving a negative asset account. `machineBookValueCents` then caps every later machine at that negative balance, so later sales book `bookValue = 0` and all proceeds as `other_income`.

**Evidence (probe + source).** `machinery-auction.ts` lines 295-300 call
`machineBookValueCents(machine, accountBalanceCents(ledger,'equipment'))`;
`machinery.ts#machineBookValueCents` (lines 1918-1933) returns the full-condition
basis when `purchaseCostCents` is absent, ignoring the zero ledger balance.
Probe (`--seed 1`): opening equipment `0c`; after one auction `-2,769,231c`;
posted loss `1,877,879c`; proceeds `891,352c`.

**Effect.** The balance sheet carries a negative equipment asset; the disposal
loss is exaggerated; and a later in-run machine sale sees a zero (or negative-clamped)
basis and books a pure gain, distorting P&L and the gain/loss split.

**Fix.** Give the opening fleet a real equipment basis at run creation (post the
opening ledger value), or in `machineBookValueCents` cap the credit at the
machine's allocated share of the equipment balance and post the remainder to a
revaluation/contra account. Add an invariant that `equipment` cannot be negative
after a disposal.

### F49-06 - Same-day relist cannot redraw the hammer

**Claim.** Market noise is keyed by `(seed, day, yearIndex, machineId)` only. Relisting and settling again on the same day reproduces the same hammer exactly, so a relist without a reserve change is information-free.

**Evidence (probe + source).** `machinery.ts#auctionRealisedGrossCents` calls
`uniform(seed, 'machinery.auction', day, rngPhaseCoordinate(yearIndex,
'auction', 'machine', machineId), 0)`; neither listing id nor attempt ordinal is
in the coordinate. Probe: first failure `934,384c`, relist, second failure
`934,384c` (equal), second fee `0`.

**Effect.** An agent that relists expecting "another sale day" burns a round; only a lower reserve or a new day changes the outcome, and nothing says so in the result.

**Fix.** Include the listing id and an attempt ordinal in the phase coordinate
(e.g. `rngPhaseCoordinate(yearIndex, 'auction', 'machine', `${machineId}:${listing.id}:${attempt}`)`),
or explicitly document and return `drawUnchanged: true` when the day has not
advanced.

### F49-07 - An open community equipment loan turns settlement into a raw invariant violation

**Claim.** The auction removes a machine without reconciling an open community equipment loan, so the dispatcher rejects the call as an invariant violation instead of a clean precondition with an enabling tool.

**Evidence (probe + source).** `machinery-auction.ts#settle_machine_auction`
(lines 357-362) filters the machine out of `machinery.machines`; the dispatcher
then runs `assertStateInvariants` (`src/farmbench/runner/dispatcher.ts`, line
1620), and `src/farmbench/engine/state/invariants-community.ts#assertCommunityEquipmentLoans`
(lines 145-197) requires every open loan's `machineId` to still exist. Probe with
a valid open `lend` loan: `VALIDATION_ERROR { reason: "INVARIANT_VIOLATION",
message: "community equipment loan LOAN-EQUIP-PROBE is invalid" }`; cash delta 0,
machine still present, listing still `open`.

**Effect.** The agent gets an opaque validation error with no recovery hint, and the listing stays stuck. The correct precondition is "return the borrowed equipment first".

**Fix.** In `settle_machine_auction` (and `relist_machine_auction`), check for an open `communityEquipmentLoans` row or `machine.onLoanTo` and return
`PRECONDITION_FAILED` with `enablingTool: 'return_equipment'` and the loan id
before pricing the sale. Alternatively settle the loan return in the same transaction.

### F49-08 - Lien is checked only when settling, not when listing

**Claim.** A pledged machine can be listed (and relisted) into a lot that is guaranteed to be refused at settlement.

**Evidence (source-verified).** `machinery-auction.ts#list_machine_auction`
(lines 37-126) has no `lienSaleGuard`; `settle_machine_auction` (lines 192-207)
and `relist_machine_auction` (lines 456-471) do, returning
`SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'release_lien'`.
`lat.md/catalog.md#Catalog bundle` documents that the lien guard is called from
every sale outlet including auctions.

**Effect.** The listing succeeds and occupies a slot even though the sale cannot settle, and the agent learns the pledge state only after the fact.

**Fix.** Run the same `lienSaleGuard` in `list_machine_auction` and return
`SALE_REQUIRES_LIEN_RELEASE` with `release_lien` there; or add a
`lienStatus` field to the list result and to the observation row.

### F49-09 - `dealerQuote` in auction results describes an unrelated machine

**Claim.** Every list/settle/relist response embeds `equipmentDealerQuote`, which is a seeded recommendation from the whole catalog. It is not a quote for the machine being auctioned, and nothing labels it as unrelated.

**Evidence (probe + source).** `machinery-auction.ts` lines 39-42, 140-143 and 398-401 spread the tool args into `src/farmbench/engine/quote.ts#equipmentDealerQuote`, which calls `dealerEquipmentRecommendation` over all catalog machines and returns that row's prices. Probe: while auctioning `utility_tractor_75`, the quote was for `skid_loader` (`usedPriceCents: 1,575,000`), while the tractor hammered at `934,384c`.

**Effect.** An agent can anchor a reserve on a price that belongs to another machine, causing a reserve failure and the 7,500c fee.

**Fix.** Remove `dealerQuote` from the auction tools, or rename it to
`dealerMarketContext` with an explicit `relatedMachineId: null` and add the
listed machine's own `auctionGrossCents`/`auctionNetCents` fields.

### F49-10 - The observation steers machine sales to the weaker outlet

**Claim.** The only machine-sale guidance in observation is `assetSales.machines` with `enablingTool: 'sell_machine'` and `quoteCents = realisticResaleValueCents`. It never mentions the auction, whose net is 1.2x-3.1x higher.

**Evidence (probe + source).** `observe-views.ts` lines 1889-1899 build the
slice; probe shows the direct quote `337,500c` versus auction net `891,352c` for
the same tractor. `src/farmbench/engine/profit-opportunities.ts` has no auction
lever (`bootstrap_machine` is the only machinery lever).

**Effect.** A sales persona is primed to pick the lower-value tool, and the higher-value path is discoverable only by reading the tool list.

**Fix.** Add an auction row to `assetSales.machines` (or a dedicated
`auctionOpportunities` slice) carrying `auctionGrossCents`, `auctionNetCents`,
a suggested reserve and `enablingTool: 'list_machine_auction'`, and add a
`get_auction_quote` opportunity once F49-01 is fixed.

## Low

### F49-11 - Tool catalog contradicts the code (and machinery-labor) on the relist fee

**Claim.** `lat.md/tool-catalog.md#Machinery and labor` says a failed reserve leaves cash untouched and the relist posts 7,500c; the code and `lat.md/machinery-labor.md#Acquisition and auctions` say the failed settlement posts it once and the relist is free.

**Evidence (probe + source).** Probe: failure `-7,500c`, relist `0c`. Code:
`machinery-auction.ts#settle_machine_auction` lines 234-263 and
`#relist_machine_auction` lines 489-509.

**Fix.** Rewrite the tool-catalog sentence to match machinery-labor and the code.

### F49-12 - `NEEDS_RELIST` result carries no enabling tool

**Claim.** Settling an already-failed listing returns `NEEDS_RELIST` without an `enablingTool`, although the alert mapping already knows the recovery tool.

**Evidence (source-verified).** `machinery-auction.ts` lines 159-168 return
`{ listingId, reason }`; `src/farmbench/engine/observe-alerts.ts` line 4436 maps
`NEEDS_RELIST: 'relist_machine_auction'`.

**Fix.** Add `enablingTool: 'relist_machine_auction'` to that result (and to any
notice carrying the code).

### F49-13 - Failed-sale fee posted to `contractor_expense`

**Claim.** The auction fee is booked to contractor expense rather than an auction/marketing fee account, misattributing the cost.

**Evidence (source-verified).** `machinery-auction.ts` lines 243-260 debit
`contractor_expense` and credit `cash`; the chart in
`src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` has no auction fee account.

**Fix.** Add an `auction_fees` (or marketing) expense account and post the fee
there.

### F49-14 - Hours are counted twice when no acquisition date is stamped

**Claim.** `engineHours` enters both `hoursFactor` and the age fallback `machineAgeYears(engineHours)`, so a machine without an acquisition date is depreciated twice for the same hours.

**Evidence (probe + source).** `machinery.ts#auctionRealisedGrossCents` lines
1986-1991 call `machineAgeYearsAt`, which falls back to
`machineAgeYears(machine.engineHours)` (lines 1844-1850, 1859-1890). Probe:
3,200 h -> 8,000 h drops gross from `934,384c` to `433,214c` (ratio 0.46) rather
than the hours-factor-only ratio 0.6.

**Fix.** When the acquisition date is absent, either use a neutral age of 0 or
apply only one of the hours channels; disclose the choice in the tool result.

### F49-15 - Auctioning a bulk tank leaves `herd.tankMachineId` dangling

**Claim.** The auction removes a machine id that herds may reference as their bulk tank, and the herd invariant only checks the field is a non-empty string.

**Evidence (source-verified).** `machinery-auction.ts` removes the machine by id
(lines 357-362); `src/farmbench/engine/state/invariants-livestock.ts` lines
112-114 check only type/non-empty; `src/farmbench/engine/livestock-tick.ts`
lines 1533-1536 look the machine up and fall back when it is missing.

**Effect.** Dairy collection silently degrades to "no tank" instead of refusing the sale or clearing the reference.

**Fix.** Either refuse the auction of a machine referenced by a herd with `PRECONDITION_FAILED` and the herd id, or clear `tankMachineId` in the settlement and post a notice.

### F49-16 - The auction observation slice is capped at four rows and can be pruned silently

**Claim.** Even open listings can be invisible: `SALES_SLICE_LIMIT` is 4 and the 900-character budget can drop the whole `auctions` slice without a truncation notice.

**Evidence (source-verified).** `src/farmbench/engine/observe-views-slices.ts`
defines `SALES_SLICE_LIMIT = 4` (line 41), `SALES_SLICE_CHAR_BUDGET = 900`
(line 48) and the prune order (lines 51-69); `observe-views.ts` slices machine
listings to 4 (line 1495). `lat.md/tools.md#Observations` documents the bounds.

**Fix.** Report `auctionsDropped`/`machineListingsDropped` counts, and put
non-terminal auction rows ahead of lower-value slices or in their own bounded
section.

## Passing checks (no finding)

- Hammer inputs: book, condition, hours, age and seeded noise all move
  `auctionRealisedGrossCents`; three live caller families exist.
- Reserve gate: a failed reserve blocks settlement, keeps the machine and posts
  no sale proceeds (`settle_machine_auction` lines 230-291).
- Settlement: the hammer really posts to cash and removes the machine; the
  seed-1 committed baseline records `targetAccount: "cash"`,
  `targetValueFlowCents: 891352`, `ledgerBalanced: true`.
- Relist fee: charged once at failure, free at relist, forged caller fee
  ignored.
- Caller price: `priceCents` is rejected at the dispatcher boundary and never
  reaches the hammer.
- `MACHINE_IN_USE`: enforced at list, settle and relist through
  `boundMachineIds`/`RESOURCE_HOLDING_STATUSES`.
- Determinism: two fresh seed-1 runs settle the identical `934,384c`; a sold
  listing cannot settle twice (`AUCTION_CLOSED`), a failed one returns
  `NEEDS_RELIST`.
- Lien at settlement/relist: `SALE_REQUIRES_LIEN_RELEASE` with `release_lien`.
- Buyer standing is intentionally untouched on the equipment-dealer path.
