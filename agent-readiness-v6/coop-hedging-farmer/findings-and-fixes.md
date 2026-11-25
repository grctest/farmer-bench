# Findings and fixes — co-op and price-hedging farmer

Severity-ranked. Every fix names a current source file and symbol. Regression scenarios are proposed, not executed.

| ID | Severity | Stage | Grounded finding | Current source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | Concurrent plan |
|---|---|---|---|---|---|---|---|---|
| F21-01 | Medium | 5 | When no engine market mark exists for a negotiation subject, `open_negotiation` seeds the fair-price base from a bounded caller `fairPriceCents`, which also seeds `seededReservationPriceCents` and the accepted-price band. | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` (`open_negotiation` invoke, `MAX_NEGOTIATION_FAIR_PRICE_CENTS` clamp), `src/farmbench/engine/negotiation.ts#seededReservationPriceCents`, `#negotiatedSalePriceWithinBand` | Derive a deterministic engine mark from the catalog for every subject (including inventory lots) and reject caller `fairPriceCents`; keep the hidden reservation engine-only. | Open negotiation on a catalog-backed subject and assert the base equals the engine mark regardless of caller value. | Supply a large caller `fairPriceCents` for an unmarked subject and assert rejection or an engine-derived base, not the caller value. | None mapped. |
