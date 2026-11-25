# Stage 5 — Negotiation and sale

Stage verdict: **Partially functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`open_negotiation`, `make_negotiation_offer`, `get_negotiation_status`, and `settle_negotiated_sale`: hidden seeded reservation, bounded rounds/expiry, engine-mark price bands, accepted-lot consumption, and caller-price rejection.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` | negotiation tools registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `fairPriceCents`, `priceCents`, `sessionId`, `quantity` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | typed validation |
| Handler | advanced-systems negotiation invokes | `make_negotiation_offer` reads persisted fair price; caller fair price ignored there |
| Engine mutation | `src/farmbench/engine/negotiation.ts#createNegotiationSession`, `#seededReservationPriceCents`, `#counterQuoteForRound`, `#submitNegotiationOffer`, `#negotiatedSalePriceWithinBand` | hidden reservation, bounded rounds, price band |
| Scheduler / Night caller | none (synchronous session) | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState` | sessions bounded |
| Observation | `get_negotiation_status` | session state and rounds visible; reservation hidden |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | accepted lot consumed once, cash posted |

## Positive path

`open_negotiation` finds the engine market mark for the subject and only falls back to a bounded caller `fairPriceCents` when no mark exists. `seededReservationPriceCents` stays hidden; `counterQuoteForRound` and `negotiatedSalePriceWithinBand` constrain counters and final price; `settle_negotiated_sale` consumes the accepted lot and posts cash.

## Negative / guard path

`VALIDATION_ERROR` when no mark and no caller fallback exists; caller `relationshipScore`/`fairPriceCents` are reported in `ignoredArgs` where superseded. Expired/exhausted rounds fail without posting a sale.

## Findings

- **F21-01 (Medium):** when no engine market mark exists for a subject, `open_negotiation` accepts a bounded caller `fairPriceCents` (`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, clamped by `MAX_NEGOTIATION_FAIR_PRICE_CENTS`), seeding the negotiation base and hidden reservation from caller input. Fix: derive a deterministic engine mark from the catalog for all subjects or disallow caller-supplied fair price entirely.
