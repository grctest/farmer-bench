# Findings and fixes — forward HTA min-price

Verdict **NOT-READY**. The clean-delivery core is real (all four variants settle at distinct engine
prices on seed 1), but the documented signing, moisture, exit and default paths are broken or
misattributed. Severity is for the forward-hta-min-price persona loop.

## F1 [Blocker] `sign_marketing_contract` provider schema omits the arguments its handler requires

- **Where:** `src/farmbench/tools/registry.ts#mutationToolArgKeys` (`:391-413`) →
  `#fallbackInputSchema` (`:435-465`); `src/farmbench/tools/registry/markets.ts` sign entry
  (`:434-676`); `src/farmbench/tools/registry.ts#exportToolSchemas` (`:1157-1218`).
- **Why:** the schema is narrowed to argument words named in the description. `buyer`, `quantity`,
  `type`, `paymentDay`, `capacityBu` and `maxMoisturePct` are dropped (`delivery_day`/
  `delivery_slot` survive only in snake_case) and `required` is `[]`, so a schema-following
  provider cannot sign any contract; the handler
  rejects with "buyer does not offer a contract for this crop". Probe:
  `TOOL_REGISTRY['sign_marketing_contract'].inputSchema.properties` has `-buyer -quantity -type
  -deliveryDay -paymentDay -maxMoisturePct` and `+delivery_day +basis +floor +signalRef +crop`.
- **Fix:** give the tool a hand-written closed `inputSchema`, or add a `REQUIRED_TOOL_ARGS` entry
  (`['buyer','buyerId']`, `['quantity','qty']`, `['type']`, `['deliveryDay','delivery_day']`) and a
  `MARKETING_CONTRACT_HANDLER_ARG_KEYS` entry listing every handler read.
- **Evidence:** source-verified + runtime registry probe.

## F2 [Blocker] Moisture-spec rejection writes a contract the invariant hub rejects

- **Where:** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (`:1218-1225`,
  `:1318-1329`) vs `src/farmbench/engine/state/invariants.ts#assertMarket` (`:1838-1851`).
- **Why:** excused bushels are neither delivered nor short, and `deliveredQuantity` is reset to
  `quantity - excusedQuantity`; a settled contract then has `deliveredQuantity < quantity`, so the
  next validated tick throws `forward contract ... is invalid`. Probe (seed 1): maxMoisturePct 15
  with a 20% lot → delivered 0, shortfall 0, status settled, invariant THROW.
- **Fix:** set `shortfallQuantity = remaining + excusedQuantity` (or keep `deliveredQuantity =
  quantity` and carry `excusedQuantity` separately) and reconcile shrink in `assertMarket`.
- **Evidence:** runtime engine probe.

## F3 [Blocker] Wet-grain shortfall is invariant-invalid (`delivered + shortfall ≠ quantity`)

- **Where:** `marketing-contracts.ts#settleDueForwardContracts` (`:1311`, `:1322-1326`) vs
  `invariants.ts#assertMarket` (`:1846-1851`).
- **Why:** shortfall is derived from gross delivered while `deliveredQuantity` is paid
  (post-shrink). Probe: 40 bu @20% vs 100 bu → delivered 37.3, shrink 2.7, shortfall 60 → THROW.
- **Fix:** derive `remaining` from `quantity - deliveredQuantity - excusedQuantity`, or store gross
  delivered and add `shrink` to the invariant equation.
- **Evidence:** runtime engine probe with `catalog.grainHandling`.

## F4 [Blocker] `cancel_forward_contract` and `claim_force_majeure` can never commit

- **Where:** `src/farmbench/tools/registry/advanced-systems.ts` cancel (`:1779-1948`), claim
  (`:1950-2041`); `src/farmbench/engine/marketing-plan.ts#cancelledForwardTerms` (`:728-731`) and
  `#relievedForwardTerms` (`:723-726`); `invariants.ts#assertMarket` (`:1805-1807`, `:1846-1851`).
- **Why:** excused statuses `cancelled`/`relieved` are not in the invariant's accepted status set
  and have zero delivered/shortfall, so the dispatcher rejects the tool result with
  `VALIDATION_ERROR`/`INVARIANT_VIOLATION`. Probe (seed 1, play CLI): cancel returned
  `INVARIANT_VIOLATION` and the contract stayed `open`.
- **Fix:** accept `EXCUSED_CONTRACT_STATUSES` in `assertMarket` (skip the delivered+shortfall rule,
  require `settlementCents !== null`) and widen `ForwardMarketingContractStatus`; or write a
  settled zero-delivery record instead.
- **Evidence:** runtime dispatcher probe (cancel) + source chain (claim).

## F5 [High] Seller shortfall is re-read as a buyer default: 50% receivable haircut + buyer blacklist

- **Where:** writer `marketing-contracts.ts#settleDueForwardContracts` (`:1367-1377`); reader
  `:863-884`; blacklist/standing `:968-1037`; appeal clearing
  `src/farmbench/tools/registry/market-channels.ts` (`:360-376`).
- **Why:** the farm's own under-delivery writes `buyer_default:<contractId>`. The deferred-payment
  pass has no status guard, so it applies `BUYER_DEFAULT_HAIRCUT_PCT` (50%) to the farm's
  receivable, blacklists the buyer, docks standing 25 and records a default. Probe: deferred_pay
  40/100 → "buyer default haircut 9200c", blacklist `["spot_elevator"]`. This contradicts
  `lat.md/marketing-channels.md` line 37.
- **Fix:** write `seller_shortfall:<id>` (or no marker); reserve `buyer_default:` for real buyer
  nonpayment; add `contract.status === 'pending_payment'` to `duePayments`.
- **Evidence:** runtime engine probe.

## F6 [High] A roll re-prices the contract to spot without settling the old-price spread

- **Where:** `src/farmbench/tools/registry/advanced-systems.ts#roll_forward_contract` (`:1478-1486`,
  `:1502-1533`, `:1550-1555`, `:1569-1580`).
- **Why:** only the fee posts; the price delta is reported `spreadSettled: false` yet the new price is persisted. Rolling a forward when spot > locked price mints the spread at delivery (the buyback is never charged); rolling at unchanged spot drops the 4.5% forward premium.
- **Fix:** settle the roll like `contractCancelOutcome` (post the old/new spread), or preserve `priceCentsPerUnit` on every variant.
- **Evidence:** source-verified.

## F7 [Medium] HTA lock, basis lock and deferred-pay storage fees are display-only

- **Where:** `marketing-contracts.ts#contractFeeBandMenu` (`:57-90`); `observe-views.ts`
  (`:1770-1786`, `:1922-1938`); `src/farmbench/engine/market-advice.ts` (`:253-282`);
  `src/farmbench/engine/calibrated-finance.ts#deferredPayStorageFeeCents` (`:109-122`).
- **Why:** no ledger path charges them. Probe (seed 1): cash delta after four signings is 750c, all
  min-price; HTA (3c/bu) and basis (1c/bu) would have added 400c. `deferredPayStorageFeeCents` has
  no caller.
- **Fix:** post the fees at their actions or remove them from the menu/observation/advice truth.
- **Evidence:** runtime play probe + `grep` showing no settlement caller.

## F8 [Medium] The fee menu is not settlement authority

- **Where:** `marketing-contracts.ts#contractFeeBandMenu` (`:57-90`) vs
  `#signForwardContract` min-price block (`:623-655`).
- **Why:** the menu shows 22.5 + 4 = 26.5c/bu premium/service, but the charge is capped at
  `MIN_PRICE_FEE_BPS` 150 bps (7.5c/bu on the probe). An agent cannot reconcile the quote with cash.
- **Fix:** publish `appliedFeeCents` per band and derive the menu from the charging functions.
- **Evidence:** runtime play probe.

## F9 [Medium] Severe elevator moisture rejection is silent and becomes shortfall

- **Where:** `marketing-contracts.ts#settleDueForwardContracts` (`:1204-1214`).
- **Why:** a lot above the severe gate (corn 22%) is skipped with no counter, notice or drying hint,
  so the agent eats the buyback and never learns why. `lat.md/environmental-systems.md` line 83
  documents the penalty but not the silence.
- **Fix:** count rejected bushels and emit a notice with `enablingTool: 'dry_batch'` (or
  `manage_storage`); optionally offer drying before default.
- **Evidence:** source-verified.

## F10 [Medium] `price_hta`'s documented `signalRef` is not on the provider schema

- **Where:** `src/farmbench/tools/registry/markets.ts#price_hta` (`:678-696`);
  `src/farmbench/tools/input-schema-fallbacks.ts#MARKETING_CONTRACT_HANDLER_ARG_KEYS` (`:259-263`).
- **Why:** the handler reads `signalRef` but the generated schema does not list it (probe:
  `-signalRef`), so a native caller cannot use the HTA advice lock documented in
  `lat.md/events-markets.md`.
- **Fix:** add `price_hta: ['signalRef']` to the handler-key map.
- **Evidence:** runtime registry probe.

## F11 [Medium] The buyback lien is dead state

- **Where:** `marketing-contracts.ts` (`:1412-1427`, removal `:843-862`);
  `src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS` (`:52-57`).
- **Why:** no consumer reads `contract_buyback_lien`; it is never enforced by `lienSaleGuard`, never
  in the payable wall, and is deleted on the next settlement pass. It also duplicates the penalty
  already posted by `payOrAccrue`.
- **Fix:** wire it into the lien guard/payable wall with a payoff key, or delete the record.
- **Evidence:** repository grep (only this file) + source-verified payable-kind set.

## F12 [Low] Signing checks the buyer blacklist by raw id, settlement by canonical standing

- **Where:** `marketing-contracts.ts#signForwardContract` (`:486-498`) vs
  `#settleDueForwardContracts` (`:1118-1135`); `src/farmbench/engine/buyer-standing.ts#standingKeyForBuyer` (`:62-79`).
- **Why:** a score-band-blacklisted buyer or an alias (`elevator-staff` vs `spot_elevator`) can be
  signed with but is blocked at delivery.
- **Fix:** call `buyerStandingBlock(state, buyer)` at signing.
- **Evidence:** source-verified.

## F13 [Low] `basePriceCentsPerUnit` is required but unused for pricing

- **Where:** `marketing-contracts.ts#signForwardContract` (`:373-392`, `:427-428`, `:538-548`).
- **Why:** the engine prices from persisted market spot; the catalog base only appears in the
  `NO_MARKET_QUOTE` echo. It reads as a caller price knob that does nothing.
- **Fix:** rename to `catalogReferenceCentsPerUnit` or drop it from the input.
- **Evidence:** source-verified.

## F14 [Low] Co-op channel premium is display-only on the contract path

- **Where:** `src/farmbench/catalog/data/markets/markets.json` (`coop_contract` 2% premium) vs
  `marketing-contracts.ts#signForwardContract` (no channel premium); `quotes.ts#get_market_channels`
  (`:342-357`) reports `enablingTool: 'sell_spot'` for it.
- **Why:** the channel advertises a premium and a sale tool the contract path does not honour.
- **Fix:** apply the channel premium to contract pricing or label it direct-sale-only; point
  contract channels at `sign_marketing_contract`.
- **Evidence:** source-verified.

## F15 [Low] Appeal reports a seeded draw that never decides, and clears seller-shortfall markers

- **Where:** `src/farmbench/tools/registry/market-channels.ts` (`:319-338`, `:360-376`).
- **Why:** `granted` is hard-coded true while `reviewDraw` is returned as if it mattered; the granted
  appeal also clears `buyer_default:` markers produced by the farm's own shortfall (F5), letting the
  farm restore reputation it caused.
- **Fix:** drop `reviewDraw` from the result, and scope marker clearing to genuine buyer-default
  records.

## F16 [Info] The scenario's v6 persona lens is test-only and does not exercise contracts

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` (`:1338-1344`);
  `src/farmbench/runner/scenario-library.ts#runV6PersonaCounterfactuals` (`:954`).
- **Why:** the lens is a market-price comparison (`550` vs `300`) labelled
  `min-price-held`/`min-price-breached`; it never signs or settles a contract, and its runner is
  called only from `tests/unit/v6-counterfactual-docs.test.ts`.
- **Fix:** add a contract-settlement step (sign + deliver + price variants) to the lens so the
  scenario's published counterfactual prices the mechanic it names.

## Verified working

- `signForwardContract` is exposed as `sign_marketing_contract`, persists each variant as
  `pricingVariant`, and rejects caller prices (seed-1 play probe).
- `contractPricingType` resolves variants and settlement honours locked HTA, unpriced-HTA spot,
  basis spread and min-price floor (seed-1 engine probe).
- `priceHtaContract` is live via `price_hta`, one-shot, crop-checked, and rejects a second lock.
- `MIN_PRICE_FEE_BPS` reduces cash at signing; `FORWARD_PREMIUM_BPS` shapes the forward offer.
- `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` is part of a real cash/payable buyback.
- Settlement posts cash or receivables per variant through `sellSpotLot` and runs every phase from
  `market-system.ts:548`.
