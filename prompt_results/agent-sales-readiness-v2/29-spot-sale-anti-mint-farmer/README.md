# The spot-sale anti-mint farmer — agentic readiness audit (v2 re-check)

**Verdict: ready with caveats.** The caller-supplied-price rejection and the engine-quote settlement chain are live in `sell_spot`; no caller path can mint cash. The residual gaps are schema/advertising drift, a second non-authoritative quote in observation, and an engine-level price argument that is capped but still accepted up to 2× the authoritative quote.

## Method and evidence labels

- Grounded in `README.md` and non-test `lat.md` docs (especially `events-markets`, `marketing-channels`, `compliance-trade`, `enterprise-economics`, `validity-evidence`, `agent-readiness`, `tool-catalog`, `tool-domains`, `simulation`).
- Every claim below is **source-verified** by opening the cited file and tracing live callers. Nothing in this folder is a runtime probe result.
- A fixed-seed dispatcher probe was attempted via `node --experimental-strip-types` with a `bun:sqlite` loader shim; it never reached tool dispatch (repeated `EIO` on `node_modules` ESM reads and a full `/tmp` tmpfs). No result is inferred from it. Committed reference evidence is cited explicitly as such.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Lots, grade and authoritative quote exposed; a legacy quote field disagrees. |
| 2. Tool exposure | [stage-2-tool-exposure.md](stage-2-tool-exposure.md) | Registered and phase-gated; schema advertises the rejected `priceCents`. |
| 3. Parameter rejection | [stage-3-parameter-rejection.md](stage-3-parameter-rejection.md) | Hard `INVALID_SALE`/`CALLER_PRICING_IGNORED`; error names no enabling tool. |
| 4. Engine quote | [stage-4-engine-quote.md](stage-4-engine-quote.md) | One authoritative chain is live; engine helper caps caller prices at 2×. |
| 5. Friction | [stage-5-friction.md](stage-5-friction.md) | Fees are posted to cash, not displayed only. |
| 6. Livestock price aliases | [stage-6-livestock-price-aliases.md](stage-6-livestock-price-aliases.md) | `PRODUCT_PRICE_ARGS` hard-rejected; finished-good aliases silently ignored. |
| 7. No-mint invariant | [stage-7-no-mint-invariant.md](stage-7-no-mint-invariant.md) | Ledger-balanced settlement with inventory consumption and quote cap. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Committed seed-1 baseline records `sell_spot OK`; no per-sale reconciliation artifact. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-06, severity ranked, with exact symbol fixes. |

## Cross-cutting source facts

- `sell_spot` is defined at `src/farmbench/tools/registry/markets-tool-sell-spot.ts:99-830` (`name` at `:103`, `phase:'E'` at `:106`), spread through `marketsToolEntries` (`tools/registry/markets.ts:60,184`) into the global registry (`tools/registry.ts:161`).
- Caller price aliases: `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:118-130`); detection at `markets-tool-sell-spot.ts:91-96`, rejection at `:187-199`.
- Authoritative quote: `counterpartySalePriceCents` (`engine/market-system.ts:1040-1061`) → `settledLotPriceCents` (`engine/market-sale-paths.ts:205-290`) → `sellSpotLot` (`engine/markets.ts:794-928`), with the 2× cap at `:849-856`.
- Observation: `buildObservation` (`engine/observe.ts:2280`) writes `saleableLots` from `observe-views.ts:619-681`; `spotQuoteForLot` is called at `:648` and exposed as `spotQuoteCentsPerUnit` at `:671-672`.
- Friction: `spotSaleFrictionCents` (`engine/transaction-friction.ts:312-337`) called at `markets-tool-sell-spot.ts:643-648`, posted as `marketing` debit / `cash` credit at `:649-675`.
- Committed evidence (not a probe): `docs/reference/scripted-year-baseline.json:47-74` records `pulse_grain_sale` seed 1 with `sell_spot OK`, `ledgerBalanced: true`, `targetValueFlowCents: 46000`; `README.md:3` records seed-1 scripted profit −20,105,289c.
