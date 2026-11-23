# Stage 2 — Signing

The agent must be able to sign each contract variant through a public tool and have the contract persist in state. This works: `sign_marketing_contract` is registered in the markets domain, validates the variant, pulls the engine/catalog price, rejects caller-supplied prices, and `signForwardContract` appends a real `ForwardMarketingContract` to `market.contracts` with `pricingVariant` for HTA/basis/min-price.

## What works

- `sign_marketing_contract` (`src/farmbench/tools/registry/markets.ts:793-922`) resolves the crop from the catalog and requires `base_price` (`:801-814`), resolves a channel buyer that actually lists the crop (`:815-831`), and restricts `deliverySlot` to the catalog-supported `morning`/`afternoon` (`:833-859`). It accepts exactly `forward`, `deferred_pay`, `hta`, `basis`, `min_price` and calls `signForwardContract` at `:886-920`. [[lat.md/tool-catalog#Markets and logistics]]
- **Caller-price rejection is verified.** Any `price` or `priceCents` argument returns `VALIDATION_ERROR` with reason `"contract type must be forward, deferred_pay, hta, basis or min_price; prices are engine-set"` (`registry/markets.ts:861-878`); the price actually passed is the catalog `crop.base_price.amount_cents` (`:892`). `price_hta` takes no price argument at all (`registry/markets.ts:927-939`).
- `signForwardContract` (`src/farmbench/engine/marketing-contracts.ts:169-421`) enforces quantity/unit/day/slot/type validation (`:177-204`), capacity and moisture specs (`:205-242`), blacklist refusal with `appealTool` (`:244-256`), and computes a safe positive notional (`:306-334`). It stores `type:'forward'` plus `pricingVariant:type` for the three priced variants (`:375-382`) so `contractPricingType` (`src/farmbench/engine/markets.ts:61-65`) still resolves the signed variant, and returns the persisted contract in `data` (`:416-420`). [[lat.md/events-markets#Contracts and futures]]
- The persisted fields the settlement path later needs are all present at signing: `basisCentsPerUnit`, `capacityBu`, `maxMoisturePct`, deferred `paymentDay`/`paymentYearIndex`/`receivableCents`, and zeroed delivery counters (`marketing-contracts.ts:379-414`). The engine function's own production caller is only the registry tool; all other callers are tests or public re-exports (`src/farmbench/public/engine.ts:822`, `public/engine-finance.ts:189`).

## What is broken or missing for an AI agent

- **Variant discovery is prose-only.** The four variants live in the tool description (`registry/markets.ts:797-798`), not in a schema enum; the fallback schema lists `type` as a free string (`input-schema-fallbacks.json`, `tools.sign_marketing_contract`). A typed caller has to guess a valid literal and read a rejection to learn one exists.
- **`price`/`priceCents` appear in the fallback schema but are always rejected.** `tools.sign_marketing_contract` includes both keys (`input-schema-fallbacks.json`), which invites an agent to send a price and get `VALIDATION_ERROR`; the rejection is correct, but the schema is misleading. [[lat.md/tool-domains#Schema fallbacks]]
- **Caller `floor`/`basis` are unbounded (F-12).** The tool forwards `floor`/`floorPriceCentsPerUnit` and `basis`/`basisCentsPerUnit` with only `Math.trunc` (`registry/markets.ts:879-880,914-919`); `signForwardContract` uses a supplied floor as `priceCentsPerUnit` (`:311-312`) and checks only positivity/safe-integer/notional (`:323-334`). The `price` rejection therefore does not cover the inputs that actually set the paid price for min-price/basis.
- **The engine function itself remains caller-trusted.** `signForwardContract` accepts `basePriceCentsPerUnit` from its caller (`marketing-contracts.ts:137,293-315`); only the registry tool substitutes the catalog price. Any future direct caller (or a scripted driver) could seed a price. The safety is at the tool boundary, not in the engine seam.
- **`deferred_pay` is a fifth variant** the persona does not use but can sign (`registry/markets.ts:864`); nothing in signing marks which variant the agent actually intended beyond the stored `pricingVariant`.

## How to fix

- Give `sign_marketing_contract` a closed enum for `type` and drop `price`/`priceCents` from its fallback keys so the provider-facing schema cannot advertise a rejected argument.
- Move price derivation into `signForwardContract` (accept a `cropId` and look up `base_price` from the catalog) so the engine seam, not just the dispatcher, refuses caller-seeded prices; keep the tool-level rejection as defence in depth.
- Return a `preview` in the signing result showing `contractPricingType`, resolved base price and the per-variant fee bands, so the agent can confirm which of the four it signed.

## Evidence

Source-verified: `registry/markets.ts:793-922` (name `:793`, price rejection `:861-878`, engine call `:886-920`), `registry/markets.ts:927-939`; `marketing-contracts.ts:169-421` (definition `:169`, pricing `:306-334`, persistence `:375-420`); `markets.ts:61-65`; `public/engine.ts:822`, `public/engine-finance.ts:189`; `input-schema-fallbacks.json`. Fixed-seed probe ran only as `noop_loop` and did not sign a contract; see folder README.
