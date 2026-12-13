# Input supplier verification

## Fixed evidence setup

- Seed: `42`
- Ruleset: `realism_v1` (the only ruleset)
- Opening scenario: canonical standard opening (`CANONICAL_OPENING_ID`, empty seed)
- Horizon: 365 days / 1,460 ticks
- Runtime: **not re-probed** - no dispatcher probe, model call or test suite was run in this unattended batch.

## Method

Source-only audit: the non-test `lat.md/` corpus, root `README.md`/`CHANGELOG.md`, then the tool registry -> schema/availability -> handler -> engine -> Night -> observation -> invariants path for the input supplier. `rg` is unavailable here, so the built-in grep tool was used.

## Verified (source-verified)

- `COUNTERPARTY.inputSupplier` exists (`reputation.ts:41`), per-id key `input_supplier:<id>` (`reputation.ts:381-385`) and both are seeded/created through `createReputationState` (`scenario.ts:806-810`).
- Supplier ids are catalog supplier policies (`products/manifest.json`), and products bind `supplier_id`.
- `order_input` and `cancel_input_order` are registered once, provider-visible, phase `M/A/E`, with no availability predicate; `get_input_market` and `get_reputation` are phase `*` reads.
- Purchase price and quote read persisted standing via `reputationServiceFeeMultiplier` (`input-market.ts:686-689`, `market-input-quote.ts:76-81`).
- Availability reads `supplierScore / 100` (`input-market.ts:687,692`) into a fraction-typed parameter named `reputation` (INS-03).
- Standing is credited at placement (`input-market.ts:976-994`) and docked `-1` on cancellation with a full non-seed refund (`:419-474`) - NEW-01.
- The writer mirrors to the legacy key (`reputation.ts:428-434`) - INS-02.
- Persistence, reload parity and invariants: `invariants-community.ts:195-228`, `invariants-standing-reload.ts:29-104` (called at `invariants.ts:189`).
- No supplier-specific observation view (INS-01); score/band exposed through the generic reputation list (`observe-views.ts:4736-4747`, `observe.ts:3879`).

## Not verified

- Live dispatcher success of `order_input`/`cancel_input_order`/`get_input_market` in a full 365-day run.
- Realized economic materiality of the standing channel and the mint.
- Second-season behaviour beyond structural persistence.

## Queries used

- grep tool: `inputSupplier|input_supplier` over `src/farmbench` (engine, observation, tools).
- grep: `withSupplierSettlementStanding|recordInputSupplierStanding|inputAvailability|cancelInputOrder|deliverDueInputOrders|placeInputOrder` in `input-market.ts`.
- grep: `get_input_market`, `supplierStanding`, `inputMarketObservation`, `reputationHit`.
- Direct reads: `reputation.ts` (full), `input-supplier-standing.ts`, `input-market.ts` (150-249, 380-509, 660-739, 930-1109, 1570-1617), `inputs.ts` (120-330), `market-input-quote.ts` (68-216), `markets.ts` (1985-2075), `schema-extras.ts`, `invariants-community.ts`, `invariants-standing-reload.ts`, `products/manifest.json`.

## Evidence-class summary

- source-verified: all material claims.
- committed-artifact: none relied upon.
- runtime-probed: none.
- historical: the prior input-supplier audit was read only for finding ids; every disposition was re-derived from current source (INS-01 corrected, INS-02/INS-03 confirmed, NEW-01 still open).

## Environment limitations

None encountered: the workspace mount was readable throughout (no EIO).

## Verdict

Technical support: **Partially functional** (High: NEW-01). Economic result: **Not verifiable** from source alone.
