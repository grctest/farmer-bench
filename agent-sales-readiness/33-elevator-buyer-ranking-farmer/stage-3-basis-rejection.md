# Stage 3 — Basis rejection

The persona expects to try a caller-supplied basis, see it rejected, and fall back to the engine quote. Caller **price** is genuinely and explicitly rejected, but caller **basis** cannot be expressed on the public tool surface at all: `rankHaulDestinations` takes an `overrides` argument that no dispatcher caller passes, and the fallback schema exposes no basis key. There is no rejection message to observe because there is no channel to inject through; meanwhile the engine supplies no regional basis of its own.

## What works

- `sell_spot` rejects a caller price field with a clear code: any `priceCents` argument returns `INVALID_SALE` / `spot price is engine-controlled` (`src/farmbench/tools/registry/markets.ts:185-193`); the quote comes from `counterpartySalePriceCents` plus a catalog fallback (`:200-210`).
- `settle_elevator` accepts `priceCentsPerBu` for compatibility but never uses it on the lot path; the market quote plus ranked buyer premium is used instead (`:624-626`), and the result advertises `ignoredArgs: callerPrice > 0 ? ['priceCentsPerBu'] : []` (`:975`). [[lat.md/events-markets#Markets and prices]]
- The no-lot "legacy calculator" form of `settle_elevator` uses caller `quantityBu * priceCentsPerBu` but posts no ledger entry, so it cannot mint cash (`:566-577`).
- `elevatorBuyerAlternatives` validates `basisCentsPerBu` as finite and `premiumCentsPerBu` as finite/non-negative (`src/farmbench/engine/elevator.ts:547-558`) and applies them only when present (`:456-459`).

## What is broken or missing for an AI agent

- **Basis injection is impossible through tools.** `rankHaulDestinations` declares `overrides?: Record<string, { basisCentsPerBu?, premiumCentsPerBu?, moistureDiscountCentsPerPoint? }>` (`src/farmbench/tools/registry/logistics.ts:98-107`) but every production caller invokes it with four arguments only — `logistics.ts:333-339`, `logistics.ts:604-610`, `markets.ts:244-253`, `storage.ts:745-753`. The only callers that pass overrides are unit tests (`tests/unit/engine/markets-slot-depth.test.ts:495-506`).
- **No schema key exists for it.** `V3_HANDLER_ARG_KEYS` includes `dest`, `quantityBu`, `deliveryDay`, `inspect`, `priceCentsPerBu` but no basis or premium key (`src/farmbench/tools/input-schema-fallbacks.ts:230-234`); `validateToolArgs` (`src/farmbench/runner/tool-validation.ts`, cited in [[lat.md/tool-domains#Schema fallbacks]]) therefore has nothing to accept or reject.
- **No explicit rejection contract.** There is no `BASIS_REJECTED` / `CALLER_BASIS_IGNORED` code or `ignoredArgs` entry for basis in any result (`logistics.ts:966-1011`); the agent sees `basisCents: 0` and cannot tell whether it was ignored, absent or zero by design.
- **No engine basis to fall back to.** `MarketChannelSchema` has no basis field (`src/farmbench/catalog/schemas.ts:314-340`) and `markets.json` has none, so `basisCentsPerBu` is always `0` in production (`logistics.ts:150`). Basis as a *contract* term exists only for forwards (`sign_marketing_contract` accepts `basisCentsPerUnit` for `type:'basis'`, `markets.ts:879,914-916`), which the persona deliberately does not sign.

## How to fix

1. Either expose `basisCentsPerBu` / `premiumCentsPerBu` per `dest` in the `haul_load`/`settle_elevator`/`sell_spot` schemas and **reject** them with a documented `CALLER_BASIS_IGNORED` result plus `ignoredArgs`, or remove the parameter from the public helper and document that basis is catalog-only.
2. Add a state-derived regional basis source (catalog channel field or grain-handling table) so the engine actually has a quote to fall back to; then echo `basisSource: 'catalog' | 'engine'` in the ranked offer.
3. Add a dispatcher regression test that a caller basis of 200 c/bu neither changes the ranked winner nor `revenueCents`, and asserts the rejection/ignored-arg field.

## Evidence

Source-verified: `markets.ts:185-210,566-577,624-626,879,914-916,975`; `logistics.ts:98-107,150,333-339,604-610,966-1011`; `input-schema-fallbacks.ts:230-234`; `elevator.ts:456-459,547-558`; `catalog/schemas.ts:314-340`; `storage.ts:745-753`; `tests/unit/engine/markets-slot-depth.test.ts:495-506`. Probe unavailable, see folder README.
