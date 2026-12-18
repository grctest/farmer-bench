# Stage 2 — Signing

Question: does `signForwardContract` accept each variant and mutate contract state through the
dispatcher, and can an agent actually express the call?

## What the docs promise

`lat.md/marketing-channels.md` says `signForwardContract` clamps caller floors and basis spreads to
`FORWARD_TERM_BANDS` and reports ignored arguments. `lat.md/events-markets.md` says
`sign_marketing_contract` accepts an optional basis `signalRef`. The tool description
(`src/farmbench/tools/registry/markets.ts`, lines 434–443) advertises forward, deferred_pay, hta,
basis and min_price.

## What works (runtime-probed, seed 1, play CLI dispatcher)

Script: `bun src/farmbench/cli.ts play --seed 1 --script /tmp/opencode/probe-contracts.txt`.

- All four variants persisted through the dispatcher: `FWD-0-1-0001` forward at 481;
  `FWD-0-1-0002` `pricingVariant: hta` at 460; `FWD-0-1-0003` `pricingVariant: basis` at 460 with
  `basisCentsPerUnit: 10`; `FWD-0-1-0004` `pricingVariant: min_price` at 500 with
  `appliedFloorCentsPerUnit: 500`.
- HTA/basis/min_price are stored as `type: 'forward'` plus `pricingVariant`, matching
  `src/farmbench/engine/markets.ts#ForwardMarketingContract` and keeping the forward-contract
  invariant satisfied. `#contractPricingType` (markets.ts lines 248–252) resolves
  `pricingVariant ?? type ?? 'forward'`.
- A caller price is rejected: `priceCents: 999` returned `VALIDATION_ERROR` "contract type must be
  forward, deferred_pay, hta, basis or min_price; prices are engine-set" (probe).
- Out-of-band basis/floor values are clamped and echoed in `ignoredArgs` rather than applied
  (marketing-contracts.ts lines 580–599).

## What is broken (source-verified)

**The provider-facing schema cannot express a signature.**
`src/farmbench/tools/registry.ts#fallbackInputSchema` (lines 435–465) narrows mutation tools through
`#mutationToolArgKeys` (lines 391–413), which keeps only argument words that appear in the tool
description/name/action. The `sign_marketing_contract` description names *forward*,
*deferred_pay*, *hta*, *basis*, *min_price*, *basisCentsPerUnit*, *signalRef* and *floor* but not
*buyer*, *quantity*, *type*, *payment day*, *capacity* or *moisture*. (`delivery_day` and
`delivery_slot` survive only in snake_case; the handler reads both spellings.)

Probe of `TOOL_REGISTRY.find(t => t.name === 'sign_marketing_contract').inputSchema.properties`:

```
+basis +basisCentsPerUnit +floor +floorPriceCentsPerUnit +signalRef +crop
+delivery_day +delivery_slot
-buyer -buyerId -cropId -qty -quantity -type -deliveryDay -deliverySlot
-paymentDay -payment_day -capacityBu -maxMoisture -maxMoisturePct -max_moisture_pct
```

`required` is `[]`. `exportToolSchemas` (registry.ts lines 1157–1218) forwards this exact schema to
providers (`src/farmbench/providers/opencode.ts` line 253, `ollama.ts` line 116), and there is no
`REQUIRED_TOOL_ARGS` entry for `sign_marketing_contract` (registry.ts lines 490–642). The handler
(`registry/markets.ts` lines 443–459) requires `buyer` via `stringArgAny(input,'buyer','buyerId')`
and will otherwise return "buyer does not offer a contract for this crop". A schema-following
agent therefore cannot sign any variant; only a model that emits extra-schema keys (accepted by the
permissive dispatch schema) succeeds. The play CLI probe worked because it accepts raw JSON.

**Smaller signing defects:**
- `price_hta`'s provider schema omits `signalRef` and `contractId` (only `contract_id`, which
  `#normalizeToolArgKeys` mirrors). The documented HTA advice lock is not expressible natively;
  `MARKETING_CONTRACT_HANDLER_ARG_KEYS` maps `signalRef` only for `sign_marketing_contract`
  (`src/farmbench/tools/input-schema-fallbacks.ts` line 262).
- `sign_marketing_contract` restricts delivery slots to morning/afternoon even though the engine
  accepts evening (marketing-contracts.ts lines 432–433, markets.ts lines 482–503).
- The buyer blacklist is checked at signing against the raw buyer string
  (marketing-contracts.ts lines 486–498) while settlement canonicalizes through
  `src/farmbench/engine/buyer-standing.ts#standingKeyForBuyer`; a score-band-blacklisted buyer can be
  signed with but blocked at delivery.
- `capacityBu` is checked only at signing, never at delivery (stage 6).

## How to fix

- Give `sign_marketing_contract` a hand-written closed `inputSchema` (or a `REQUIRED_TOOL_ARGS`
  entry plus a `MARKETING_CONTRACT_HANDLER_ARG_KEYS` entry) declaring `crop`, `buyer`, `quantity`,
  `type`, `deliveryDay`, `deliverySlot`, `paymentDay`, `basisCentsPerUnit`,
  `floorPriceCentsPerUnit`, `capacityBu`, `maxMoisturePct`, `signalRef`, with
  `type`/`quantity`/`buyer` required.
- Add `signalRef` to the `price_hta` handler-key map.
- Use `buyerStandingBlock` at signing so the gate matches settlement.
