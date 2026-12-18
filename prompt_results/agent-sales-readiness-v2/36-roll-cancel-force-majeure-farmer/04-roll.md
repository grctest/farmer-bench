# Stage 4 — Roll

Question: does `roll_forward_contract` change contract state and pay the published roll fee?

## The handler is real

`src/farmbench/tools/registry/advanced-systems.ts#rollForwardContractTool` (1428–1595),
registered by `advancedSystemsToolEntries` (3077–3086), `domain: markets`, `phase: '*'`.

What it does when it runs:

1. Resolves `contractId` from args (1439) and requires an `open` contract (1447–1453).
2. Reads the engine spot quote `marketPrice(market, marketCrop(contract.cropId))` (1455) and refuses
   with `VALIDATION_ERROR` when there is no quote.
3. Keeps the price for a priced HTA, min-price or basis (`htaPriceLocked` / `variantPricePreserved`,
   1478–1486); otherwise re-prices the contract to the engine spot (`rollPriceCents`, 1483–1486).
   No caller price is read.
4. Calls `contractRollOutcome` (1489–1494) with `quantity = quantity - deliveredQuantity`.
5. Charges `outcome.feeCents` as a balanced `marketing` debit / `cash` credit (1515–1532), with an
   `INSUFFICIENT_FUNDS` refusal naming `borrow_operating_line` (1505–1513).
6. Writes the rolled delivery day/year and price back to `market.contracts` (1550–1566).

So the intended answer is "yes": state mutation plus the 4¢/bu published roll fee, with the spread
reported as unrealized (`spreadSettled: false`, 1576–1580).

## Why it cannot happen

### R1 [Blocker] The required-argument table gives `roll_forward_contract` the futures arguments

- **Where:** `src/farmbench/tools/registry.ts:577` declares
  `roll_forward_contract: [['positionId', 'position']]`. `withRequiredArgs` (738–785) turns that into
  an `allOf`/`anyOf` clause on the provider schema *and* on the dispatch validation schema
  (876–902). The handler reads only `contractId` (`advanced-systems.ts:1439`), while
  `positionId`/`position` belong to `roll_futures` (`advanced-systems.ts:1612-1613`), which has no
  entry at all.
- **Compounding table:** `src/farmbench/tools/input-schema-fallbacks.ts:145`
  (`CROSS_CUTTING_HANDLER_ARG_KEYS.roll_forward_contract`) advertises
  `['positionId','position','side']` instead of `contractId`/`contract_id`.
- **Why it matters:** the tool cannot be invoked. Native callers are told the wrong required field;
  passing it reaches the handler with an empty `contractId` and returns `UNKNOWN_CONTRACT`.
- **Evidence:** runtime-probed with `--seed 1` play dispatcher:
  - `call {"name":"roll_forward_contract","args":{"contractId":"FWD-0-1-0001","deliveryDay":250}}`
    → `{"ok":false,"code":"VALIDATION_ERROR","data":{"tool":"roll_forward_contract","issues":[{"path":"","message":"must have required property 'positionId'"},{"path":"","message":"must have required property 'position'"},{"path":"","message":"must match a schema in anyOf"}]}}`
  - `call {"name":"roll_forward_contract","args":{"positionId":"FUT-0-1-001"}}`
    → `{"ok":false,"code":"UNKNOWN_CONTRACT","data":{"contractId":""}}`
- **Fix:** change `registry.ts:577` to `roll_forward_contract: [['contractId', 'contract_id']]` and
  add `roll_futures: [['positionId', 'position']]`; change
  `input-schema-fallbacks.ts:145` to `roll_forward_contract: ['contractId', 'contract_id']` and add
  the futures keys under `roll_futures`. Add a parity test binding each tool's required groups to the
  keys its handler actually reads.

### R2 [Medium] Rolling a non-HTA contract re-prices it to today's spot with no slot/capacity re-check

- **Where:** `advanced-systems.ts:1483-1486` and `1550-1555`.
- **Why:** a forward signed at the 4.5% premium offer (`marketing-contracts.ts:395-408`) loses that
  premium on any roll; the new delivery slot is not validated against the new day, and the buyer's
  receiving capacity (`capacityBu`) is not re-checked. The "engine delivery-day quote" is really the
  current spot because no forward curve exists for contracts.
- **Fix:** preserve the contract price by default (or require an explicit `acceptReprice`), and
  revalidate the delivery slot/day and buyer capacity before committing.

### R3 [Medium] In-band caller fee override (see B2)

- Same evidence as B2: `advanced-systems.ts:1474,1493` → `marketing-contracts.ts:1543-1562`.

## Verdict for the stage

**Fails.** The handler would settle correctly, but **R1** makes the tool uninvokable, so the roll fee
is never charged in a real session.
