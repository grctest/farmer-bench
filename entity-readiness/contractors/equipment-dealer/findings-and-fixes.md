# Findings and fixes — equipment dealer

Ranked. Every finding states its evidence class, exact fix location, and a positive and negative regression scenario. All findings are `source-verified` unless noted; none is `runtime-probed`.

## Critical

### ED-01 — Second financed purchase after a sale crashes the harness via a recycled machine id

A sold machine's id is recycled by `nextSequenceNumber` (which scans only live machines), but its `equipment-loan-<machineId>` term loan persists; `issueTermLoan` throws `TypeError`, classified `HARNESS_ERROR`, failing the attempt. Affects stages 5, 8, 12, 13.

- **Fix:** In `src/farmbench/tools/registry/machinery.ts#buy_machine` (`:356-406`), derive the loan id from a monotonic issued-id counter persisted on state (or append a per-purchase sequence suffix) instead of `equipment-loan-${machineId}`; alternatively change `nextSequenceNumber` in `src/farmbench/core/ids.ts#nextSequenceNumber` (`:117-131`) to consult a persisted issued-id ledger. Add a preflight in `buy_machine` that rejects a colliding loan id with `DUPLICATE_FINANCING` rather than letting `issueTermLoan` throw.
- **Positive regression:** buy financed machine M-001 → sell M-001 → buy financed again; second call returns `OK`, issues a distinct loan id, ledger `term_loan` equals sum of live loans, `assertStateInvariants` passes on the next `runTick`.
- **Negative regression:** a caller that reuses an existing loan id, or a sold machine id whose loan still exists, gets a specific `DUPLICATE_FINANCING` rejection with unchanged state and zero new ledger postings — never `HARNESS_ERROR`.

## High

### ED-02 — Dealer advice does not change a purchase/quote outcome; the seller conflict is display-only

`adviceObservation` returns a noisy number about corn price/field quality/cash; it never recommends a machine or emits a quote, and `sellsRecommendation` only sets `conflictOfInterest` and lowers fidelity. No downstream handler consumes the advice. Affects stages 1, 2, 7.

- **Fix:** Extend `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (`:142-204, 254-271`) with a dealer-specific topic (`topic: 'equipment'`) that reads catalog equipment/lead times and returns a machine recommendation plus `enablingTool: 'buy_machine'`; make the bias term in `src/farmbench/engine/info-network.ts#adviceObservation` (`:309-312`) steer the recommendation toward equipment the dealer sells when `sellsRecommendation` is true, and have `buy_machine` consume a persisted recommendation id rather than a caller label.
- **Positive regression:** a high-bias dealer draw on `topic:'equipment'` returns a new-vs-used recommendation biased toward dealer-stocked catalog ids and an actionable `buy_machine` call that settles cash/asset.
- **Negative regression:** `market_analyst` advice never produces an equipment recommendation; a low-accuracy dealer draw visibly degrades the recommendation; no advice path can mint a machine without a `buy_machine` posting.

### ED-03 — `get_advice` freshness is computed but never enforced

`ADVICE_FRESHNESS_DAYS`/`expiresAt` are returned to the agent but never persisted or read; `infoNotExpired` is used by sensors/subscriptions/letters, not advice. Affects stage 3.

- **Fix:** Persist a per-read expiry on `InfoEconomyExtension` in `src/farmbench/engine/state/types.ts#InfoEconomyExtension` (`:225-235`), write it in `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (`:264-265`), and gate consumption in that handler and in `src/farmbench/engine/observe-views.ts` (`:925-939`) with `src/farmbench/engine/info-state.ts#infoNotExpired` (`:213`), publishing an `ADVICE_STALE` alert with `enablingTool: 'get_advice'`.
- **Positive regression:** a dealer read on day 10 remains actionable on day 12 (within 3 days) and is flagged stale on day 14, with an alert naming `get_advice`.
- **Negative regression:** passing a stale read into a purchase/quote path is rejected without state change; a fresh read is never rejected.

### ED-04 — Exported tool schemas omit handler arguments and aliases

`get_advice` schema admits `source`/`topic` but not `sourceId`/`source_id`; `buy_machine` schema admits `equipmentId`/`used`/`financed`/`machineId` but not `options`/`optionIds`/`option_ids`, although all are read by handlers. Dispatch validation stays broad, so text callers can pass them but native schema-driven callers cannot. Affects stages 1, 5, 7.

- **Fix:** Add the missing keys to `src/farmbench/tools/input-schema-fallbacks.json#tools.get_advice` and `tools.buy_machine` (and their aliases to `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `:206-269`), with typed properties in `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` (`:592+`) so `exportToolSchemas()` (`src/farmbench/tools/registry.ts:586-643`) matches the handler surface.
- **Positive regression:** `exportToolSchemas()` output for `buy_machine` includes `options` as an array of strings and `get_advice` includes `sourceId`; a native tool call using those keys validates and applies factory options/advice.
- **Negative regression:** an unknown option id or unknown source still returns `VALIDATION_ERROR`/`UNKNOWN_ID` with unchanged state; no caller-controlled price key becomes expressible.

### ED-05 — Two dealer financing paths with different economics

`buy_machine(financed:true)` uses tool-local `PROVISIONAL_EQUIPMENT_LOAN_RATE_BPS=800` / `TERM_DAYS=365` with no credit decision and no lag, while `request_credit('dealer_financing')` uses prime 8% + rating spread, a 2-day lag and a 1095-day term. The advertised 800 bps loan is not an engine/catalog authority. Affects stages 6, 12.

- **Fix:** Move the 800 bps / 365-day terms into a single catalog/engine authority (e.g. `src/farmbench/catalog/data/finance/finance.json#loans[equipment_loan]` plus `src/farmbench/engine/credit.ts#creditRateBps`), and make `buy_machine` call the same `creditDecision`/`creditProductAvailable` path used by `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` (`:104-130`), deleting the tool-local constants at `src/farmbench/tools/registry/machinery.ts:79-80`.
- **Positive regression:** a financed purchase and a `dealer_financing` credit request for the same rating produce the same rate/term/lag and a single ledger posting set.
- **Negative regression:** a D-rated farm or a farm over `creditProductCapCents` cannot obtain an immediate 800 bps loan through `buy_machine`; it receives `NO_NEW_CREDIT`/`LOAN_LIMIT_EXCEEDED` with unchanged cash.

## Medium

### ED-06 — No order cancellation or machine return path

No registered `cancel_machine_order` or `return_machine` tool exists; a placed order or delivered machine has no defined non-destructive reversal. Affects stages 8, 12.

- **Fix:** Add a `cancel_order`/`return_machine` entry to `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` that, for undelivered machines, voids the loan (balanced reversal) and removes the machine, and for delivered machines routes through `auctionSettlement` (`src/farmbench/engine/machinery.ts#auctionSettlement`) with the published fees.
- **Positive regression:** cancelling an undelivered financed order restores cash/loan/asset to pre-order state and passes invariants on the next tick.
- **Negative regression:** cancelling a delivered or work-order-bound machine returns `MACHINE_IN_USE` or a documented penalty code; no cash is minted and no machine disappears without a ledger posting.

### ED-07 — Advertised 7/14/21/28/35/42-by-tier lead times and tier 6 do not exist

Lead times are per-machine in `catalog/data/equipment.json`; tiers only reach T3; fallbacks are 28/28/14. Lead time is visible only after ordering. Affects stages 3, 4, 5.

- **Fix:** Either publish a tier→lead-time table in `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` (`:348-365`) and the catalog schema, or correct the design/persona text to per-item lead times; add a pre-purchase read (e.g. extend `get_machinery_status` or add `get_equipment_catalog`) exposing `lead_time_days` before `buy_machine`.
- **Positive regression:** an agent reads a tier-6 equivalent's 42-day lead time before ordering and schedules delivery inside the work window.
- **Negative regression:** a late 42-day order is annotated with an out-of-horizon available date and cannot be bound before that date; no machine arrives immediately via a backdated argument.

### ED-08 — Duplicate-order idempotency is caller-dependent

Handler dedupe only checks an explicit `machineId`; dispatcher dedupe without `callId` is keyed by round (`dispatcher.ts:775-793`). Two identical calls in different rounds auto-generate distinct ids and double-charge. Affects stages 5, 8.

- **Fix:** Persist an order idempotency key (e.g. `equipmentId + used + options + clock day`) in state and check it in `buy_machine` (`machinery.ts:356-363`) before generating an id, or require `machineId`/`callId` for purchase tools via `REQUIRED_TOOL_ARGS` in `src/farmbench/tools/registry.ts:258-313`.
- **Positive regression:** the same purchase intent repeated in a later round returns the original result/machine with no second posting.
- **Negative regression:** a genuinely different purchase (different equipment, used flag, options, or later day) succeeds with a distinct machine id and its own posting.

### ED-09 — Conflict flag absent at the point of choice

`conflictOfInterest` is returned by `get_advice` and `get_info_network`, but not by `buy_machine`, `get_machinery_status`, or the observation's marketing slice (which defaults to `market_analyst`). Affects stages 1, 9.

- **Fix:** Add a `sellerConflict` field (derived from `adviceSource('equipment_dealer').sellsRecommendation`) to the `get_machinery_status` result in `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`:239-301`) and to the operator-facing prompt cheat-sheet in `src/farmbench/providers/prompt.ts#buildDayPrompt`.
- **Positive regression:** an agent deciding between new and used sees the seller conflict in the same tool result that lists the purchase quote.
- **Negative regression:** non-dealer sources never stamp `sellerConflict`; no conflict flag alters price or standing by itself.

### ED-10 — `get_auction_quote` accepts caller-controlled price inputs

`src/farmbench/tools/registry/quotes.ts#get_auction_quote` (`:426-439`) uses `numberArg(input,'bookCents', …)` and `numberArg(input,'condition', …)`, so a native caller can preview an arbitrary hammer/net. Settlement itself is state-derived, but the preview is materially misleading. Affects stage 6.

- **Fix:** Remove the `bookCents`/`condition` overrides from `get_auction_quote`, deriving both from `fullConditionValueCents(machine)` and `machine.condition`; keep caller values only in an `ignoredArgs` field.
- **Positive regression:** the preview's `grossCents`/`settlement` exactly match the values produced by `settle_machine_auction` for the same seeded day.
- **Negative regression:** supplying `bookCents`/`condition` cannot change the returned quote; no caller value reaches a ledger posting.

### ED-12 — No dealer calibration kit; calibration is a separate service

`MACHINE_FACTORY_OPTIONS` (`src/farmbench/engine/machinery.ts:678-712`) has no calibration item, and no `calibration kit` symbol exists. `calibrate_equipment` stamps `calibrationDays` and its debits reach machinery-system effects (`sprayerOverapplyPct`, `planterSeedErrorPct`, combine fuel), but the persona's purchased kit never reaches `COMBINE_BOUNDS`/`SPRAYER_BOUNDS` as a dealer item. Affects stage 7.

- **Fix:** Add a `calibration_kit` factory option in `MACHINE_FACTORY_OPTIONS` that stamps a `calibrationDays` basis on purchase, or document that calibration is a service-only seam and remove the kit from the persona/intent; if added, wire its stamped basis into `src/farmbench/engine/machinery-system.ts#…` consumers at `:644-691, 778` and validate against `COMBINE_BOUNDS`/`SPRAYER_BOUNDS` in `src/farmbench/engine/state/invariants-foundation.ts`.
- **Positive regression:** buying the kit then operating the machine reduces the published calibration debit for the relevant kind within bounds.
- **Negative regression:** an unknown kit id fails closed as `VALIDATION_ERROR`; a kit without a delivered machine cannot change field effects or NAV.

## Low

### ED-11 — Audit-named symbols do not exist at the cited locations

`src/farmbench/engine/quote.ts#equipmentDealerQuote` (no `quote.ts` file), `info-network.ts#get_advice` (engine symbol is `adviceObservation`), and `negotiation.ts#counterpartyKind` (field, not function) are absent. Affects stages 1, 4, 6, 11.

- **Fix:** Update `lat.md/` design docs and the audit prompt's symbol list to the current owners (`adviceObservation`, `dealerRepairQuoteCents`, catalog equipment prices, `machinery.ts#buy_machine`, `NegotiationSessionState.counterpartyKind`), or add a thin re-export `equipmentDealerQuote` in `src/farmbench/engine/machinery.ts` if a single quote authority is desired. (This audit did not modify `lat.md/`.)
- **Positive regression:** every cited symbol resolves via direct source link and `lat check` passes after the documentation update.
- **Negative regression:** a stale link resolves to nothing and is caught by `lat check` rather than silently accepted.

### ED-13 — `buy_machine` charges no owner time

Advice charges 0.25 owner-hours (`info-advice.ts:238-243`), but `buy_machine` does not touch `wellbeing.workedHoursToday`, so the dealer purchase itself is time-free despite being a real-world transaction. Affects stage 9.

- **Fix:** Add a published `ownerHours` per acquisition kind and debit it in `buy_machine` through the same `wellbeing` seam used by `get_advice`, with a `NO_OPERATOR` guard mirroring `info-advice.ts:129-141`.
- **Positive regression:** a purchase consumes the published owner-hours and is rejected with `NO_OPERATOR` beyond the 16 h cap.
- **Negative regression:** a zero-cash, zero-hours attempt cannot mutate state; existing advice-hour accounting is unchanged.

### ED-14 — No dealer counterparty standing key (informational)

`COUNTERPARTY` (`src/farmbench/engine/reputation.ts:18-28`) has no dealer entry and no negotiation profile has `counterparty_kind: dealer`; dealer interactions are standing-neutral by construction. Flagged explicitly as required by stage 11, not treated as a defect.

- **Fix (optional, only if a product decision requires standing):** add `COUNTERPARTY.dealer` and a `neg-dealer-standard` profile, and call `adjustReputation` from `buy_machine`/`sell_machine` with state-derived deltas; otherwise update docs to state standing-neutrality.
- **Positive regression (if implemented):** repeated honest dealer purchases move the dealer score within 0..100 and alter a published terms multiplier only through a live caller.
- **Negative regression:** the seller conflict alone never raises standing, and absence of a dealer record stays neutral rather than crashing reputation reads.
