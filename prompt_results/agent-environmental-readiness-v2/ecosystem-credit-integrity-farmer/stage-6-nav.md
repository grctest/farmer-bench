# Stage 6 — NAV

Question: do credits enter NAV or remain off the balance sheet?

## Design intent

`lat.md/validity.md` and `lat.md/finance.md` define NAV inclusion of settled credits.

## What works (source-verified)

- `ecosystem-markets.ts#ecosystemCreditsNavCents:391-409` computes a NAV component and `scoring.ts` includes ecosystem credit Cents; settlement writes a `credits settled` note (`advanced-systems.ts:1807`) consumed by the NAV filter.

## What is broken / missing for an AI agent

- **Low finding:** the NAV filter keys on the free-text literal `(record.note ?? '') !== 'credits settled'` (`:399`). Any settlement path that omits the exact note would be double-counted (or excluded), and the string is not discoverable as a typed API contract.

## How to fix

Add typed `settledYearIndex`/`settledDay` to `EcosystemMarketRecordState` and filter on those instead of the note string.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: ecosystemNavCents (:715) is live; free-text settlement marker (Low) remains open.
