# Stage 6 — Settlement

Question: are final moisture and heat damage reflected in delivered bushels and revenue?

## Design intent

`lat.md/compliance-trade.md` defines elevator grade discounts at delivery.

## What works (source-verified)

- Lot moisture and grade are persisted through aeration/drying and read at sale (`drying.ts#effectiveGradeForLot:803`); `grade-discounts.ts` prices `heat_damaged`, `sample` and sound grades. Fan and fuel costs are posted to the ledger (`storage.ts:788-793`, `:996`), so the agent's aeration choices reach cash and NAV.

## What is broken / missing for an AI agent

- Settlement itself is correct. The upstream seam is that direct engine callers can supply favourable air (finding 1), which would let a non-tool path settle a moisture outcome the weather never supported.

## How to fix

Attest air source in `aerateGrainLot` so every settled moisture/grade trace backs to seeded weather.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: final moisture and heat damage settle through the live storage/market path.
