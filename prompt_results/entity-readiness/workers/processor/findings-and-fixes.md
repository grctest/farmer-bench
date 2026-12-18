# Findings and fixes — `COUNTERPARTY.processor`

Severity ranking: Critical (core-loop blocker, state corruption, harness crash, money mint) → High (advertised capability dead, materially misleading, economically exploitable, major compliance gap) → Medium (partial mechanic, hidden state, material agent friction) → Low (localized schema/document/helper drift).

**Counts: 0 Critical · 0 High · 2 Medium · 2 Low.** Every finding is source-verified; none is runtime-probed.

---

## PROC-M1 (Medium) — Catalog per-processor reputation keys are read but never seeded or written

- **Evidence (source-verified):**
  - `src/farmbench/catalog/data/markets/markets.json` declares `processors[].reputation_key` = `processor:prairie_processing` and `processor:county_lockup`; the loader validates the shape at `src/farmbench/catalog/markets.ts:52–54` and `catalog/schemas.ts:498`.
  - `send_to_processing` reads standing through exactly those keys: `src/farmbench/tools/registry/markets.ts:1426–1429` (`processorReputationKey(processorId)` → `getBuyerStanding`), and observation mirrors it at `src/farmbench/engine/observe-views.ts:2016–2019`.
  - `src/farmbench/engine/reputation.ts#resolveProcessorReputationKey` (345–354) returns base `COUNTERPARTY.processor` whenever `state.reputation.counterparties[processor:<id>]` is absent.
  - No runtime seed/writer creates the per-id key: `src/farmbench/engine/scenario.ts#buildStartingState` (811–815) seeds only `Object.values(COUNTERPARTY)`, `NAMED_LANDLORD_ID` and `neighbour:<id>`; both live `recordProcessorStanding` calls omit `processorId` (`markets.ts:1915–1919` via `recordWelfareReputation`; `tools/registry/programs.ts:1812–1816`). `reputation.ts#getProcessorReputationScore` (356–364) has no source caller — only tests (`tests/unit/engine/enh-slice-17b.test.ts`).
  - This is the open caveat carried from the matching audit as **PR-M1**; current source confirms it.
- **Why Medium:** the base `COUNTERPARTY.processor` loop is fully live, so this is not a core-loop blocker; it is a partial mechanic with hidden state — two catalog processors with distinct slot-ledger keys (`livestock-processing.ts#processorSlotLedgerKey` 179–185) share one reputation standing, and a documented catalog field is validated but inert.
- **Exact fix (source):**
  1. In `src/farmbench/engine/scenario.ts#buildStartingState`, extend the `createReputationState([...])` list (811–815) with the catalog processors' `reputation_key` values (pass the catalog into the builder or use `marketsCatalog.processors.map(p => p.reputation_key)`), so each key is seeded at `DEFAULT_REPUTATION_SCORE = 50`.
  2. Thread `processorId` through the writers: change `reputation.ts#recordWelfareReputation` to accept an optional `processorId` and forward it to `#recordProcessorStanding`; call it from `markets.ts:1915` with the resolved `processorId` (from `markets.ts:1426`). Keep `programs.ts:1812` passing the clawback's processor id when one exists. `recordProcessorStanding` already seeds a missing per-id key from the base record (317–329) and mirrors the delta to the base key (330–336), so no new state shape is needed.
  3. Remove the silent fallback for *written* processors: in `reputation.ts#resolveProcessorReputationKey`, keep the fallback only for genuinely unknown ids, and have the read-side (`buyer-standing.ts#standingKeyForBuyer` 68–77) publish the resolved key in `get_processor_queue`/`buyerTerms` so an agent can tell which processor it is priced against. If per-processor differentiation is *not* intended, the alternative fix is to delete `reputation_key` from `markets.json` and collapse all `processorReputationKey(...)` reads to the base key — but the catalog currently validates the field as authoritative, so seeding is the consistent choice.
- **Positive regression:** with two seeded processors, deliver to `prairie_processing` (welfare gain) then read `get_reputation('processor:prairie_processing')` and `get_reputation('processor:county_lockup')`; the first score rises, the second stays at 50, and a later `send_to_processing` prices against the first score.
- **Negative regression:** `get_reputation('processor:unknown_id')` (no such key) still resolves to base `processor` without throwing, and a forged `processor:<id>` argument cannot create or price a standing (processor id remains catalog-derived at `markets.ts:1426`).

---

## PROC-M2 (Medium) — Band-caused `BUYER_SUSPENDED` names a tool that cannot disclose the band

- **Evidence (source-verified):**
  - `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` (222–235): when `blacklistCause === 'band'` it returns `{ code:'BUYER_SUSPENDED', enablingTool:'get_market_standing' }`; when `'list'` it returns `'appeal_contract_default'`. Its own comment (217–220) concedes a band blacklist has no appeal path and merely points at a readout.
  - `src/farmbench/tools/registry/market-channels.ts#get_market_standing` (442–460) returns only `defaults`, `blacklistedBuyers`, `counterpartyStanding` (delivery standing) and `directSales` — never a reputation score or `reputationBand`.
  - `src/farmbench/tools/registry/community.ts#get_reputation` (419–485) is the tool that publishes `band` for every counterparty.
  - The band block is reachable for a processor: `reputationBand(score) = 'blacklisted'` below 15 (`reputation.ts#reputationBand` 93–100); negative writers include `programs.ts:1812` (−1..−25) and `recordWelfareReputation` (down to −5, `reputation.ts:436–440`). `send_to_processing` returns the block unchanged at `markets.ts:1429–1436`.
- **Why Medium:** material agent friction and a misleading enabling tool — the rejection is specific and non-destructive, but the prescribed next step cannot explain the cause or the recovery. A positive recovery writer exists (`animal-care.ts#rehome_livestock` +2 at 1841–1847) but is never named.
- **Exact fix (source):** in `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`, change the band branch to `enablingTool: 'get_reputation'` and include the counterparty in the result data where callers allow it (e.g. add `counterpartyId: standing.buyerId` to the block object and echo it at `markets.ts:1430–1436`). Keep `'appeal_contract_default'` for `'list'`. Optionally add `'rehome_livestock'` as a second hint in `send_to_processing`'s rejection data when the buyer is a processor, since it is the only non-processing positive writer.
- **Positive regression:** drive a processor to score 10, call `send_to_processing`; the rejection is `BUYER_SUSPENDED` with `enablingTool:'get_reputation'`, and calling `get_reputation('processor')` shows `band:'blacklisted'` and `score:10`; `rehome_livestock` raises the score and unblocks the next sale once it exceeds 14.
- **Negative regression:** a buyer on the persisted blacklist (`blacklistCause:'list'`) still returns `enablingTool:'appeal_contract_default'`; a neutral-score processor (50) is not blocked at all.

---

## PROC-L1 (Low) — Advertised `pickup_day` alias for `send_to_processing` is silently ignored

- **Evidence (source-verified):**
  - `src/farmbench/tools/input-schema-fallbacks.ts` lists both `pickupDay` and `pickup_day` (865–866) inside `ENV_READINESS_HANDLER_ARG_KEYS`, spread into `V3_HANDLER_ARG_KEYS` (1119) → `COMMON_TOOL_ARG_KEYS` (1200–1201) → `fallbackArgKeysFor` (1401–1412), so the provider schema for `send_to_processing` advertises `pickup_day` (corroborated by committed artifact `input-schema-fallbacks.json`, which is dated evidence only).
  - `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` has no `pickup_day` entry (compare `herd_id: 'herdId'` at 272 and `head`/`head_count: 'headCount'` at 305–306); `#normalizeToolArgKeys` therefore does not mirror it.
  - The handler reads only camel case: `src/farmbench/tools/registry/markets.ts:1451–1455` `numberArg(input,'pickupDay', state.clock.day + processorSettlementLagDays)`.
- **Why Low:** localized schema/handler drift; a caller using the documented snake_case spelling gets the default pickup day with no `ignoredArgs` echo.
- **Exact fix (source):** add `pickup_day: 'pickupDay'` to `TOOL_ARG_ALIASES` in `src/farmbench/tools/registry-types.ts` (near lines 305–308), or change `markets.ts:1451` to `numberArgAny(input, 'pickupDay', 'pickup_day', default)` if the alias table is kept minimal. No schema bump is needed because the key is already advertised.
- **Positive regression:** `send_to_processing` with `pickup_day: 30` books a `PROC-<year>-<day>-<n>` item with `dueDay: 30` (or the 365-rollover equivalent) and returns the chosen day.
- **Negative regression:** `pickup_day: -1` or a non-integer returns `VALIDATION_ERROR` with `pickupDay`/`earliestDay`, leaving state unchanged.

---

## PROC-L2 (Low) — Observation `buyerTerms` omits the processor standing band and under-declares processor fields

- **Evidence (source-verified):**
  - `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (2015–2034) publishes `processorStandingKey`, `processorPriceMultiplier`, `processorTermsMultiplier`, `processorReputationScore`, `processorDeliveryStanding`, but no processor band; `standingBand = reputationBand(elevatorScore)` (2021) is the elevator's band.
  - `src/farmbench/engine/observe.ts#ObservationSales.buyerTerms` (2526–2531) declares only `standingBand`, `blacklisted`, `priceMultiplier`, `enablingTool` — none of the processor fields are typed.
  - `get_reputation` (`community.ts:437–475`) does publish `band` for the processor, so the information exists but is not in the daily observation slice.
- **Why Low:** localized observation/type drift; the standing *change* is visible via the score and multipliers, but the band/threshold is not, adding a status-tool round trip.
- **Exact fix (source):** add `processorStandingBand: reputationBand(appliedProcessor.score)` to the `buyerTerms` object at `observe-views.ts:2020–2033`, and extend the `buyerTerms` interface at `observe.ts:2526–2531` with the processor fields actually emitted (`processorStandingKey`, `processorPriceMultiplier`, `processorTermsMultiplier`, `processorReputationScore`, `processorDeliveryStanding`, `processorStandingBand`). Leave `standingBand` as the elevator band with its existing meaning.
- **Positive regression:** after a welfare gain that crosses 85, `observation.sales.buyerTerms.processorStandingBand === 'trusted'` and `processorReputationScore >= 85` in the same projection.
- **Negative regression:** with an untouched farm (score 50), the band is `'neutral'` and no processor field throws or appears under a mislabeled elevator basis; `settlementBasis.persistedIds` remains disjoint from advisory slices.

---

## Resolved since prior audit (current source confirms; do not re-report as open)

- **Prior stage documents (historical)** claimed generic "Pass" on exposure, reachability, execution, effectiveness, durability and repeatability with thin evidence. Current source confirms the base loop, but this audit adds the four concrete findings above and downgrades stage 5 to Partially functional; the prior "Not verifiable" stage 5 is preserved as the runtime caveat.
- **`recordProcessorStanding` has a live clawback writer** — confirmed at `tools/registry/programs.ts:1812–1816` (ecosystem permanence clawback). No open finding.
- **`reputationTermsMultiplier` has four live callers** — `buyer-standing.ts:206`, `credit.ts:904`, `consultation.ts:601`, `elevator.ts:1316` (plus `reputation.ts:188`). No open finding.
- **`send_to_processing` books a dated receivable collected on the agreed pickup day** — receive at `markets.ts:1891–1901`, Night collection at `market-system.ts#settleDueProcessing` (1124–1133, called at 549–550). No open finding.
- **`VALUE_ADDED_PENDING_EXPIRY_DAYS` exposes pending-spoilage state on the alert path** — `observe-alerts.ts:2226` → `valueAddedAlerts` filter (2241–2249). No open finding.
- **New/renamed symbols present:** `observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage` (41, 629), `reputation.ts#regulatorStandingView` (492–515, consumed at `observe-views.ts:6055`). Confirmed; not findings.
- **Prior PROC-A1 ("processor is a reputation key, not a named person")** — not a defect under this prompt's framing: "The stakeholder is reputation and relationship state, not a persona with a home life." The abstract `COUNTERPARTY.processor` key with catalog `reputation_key` variants is the intended identity. Closed as accepted-by-design.
- Runtime was not re-probed; no fixed-seed dispatcher probe was authorized. All findings are source-verified or explicitly marked historical/committed-artifact.
