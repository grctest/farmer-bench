# Honey storage grade

Covers `lat.md/enterprise-economics.md#Apiary quality` (committed-artifact) against source
(source-verified).

## Storage conditions

`advanceHoneyStorage` (`src/farmbench/engine/apiary-quality.ts:310`) moves storage
temperature and humidity toward ambient by the day count, resetting on day 1 and capped at a
365-day span. Default honey moisture is
`15 + (ambientHumidity − 50) × 0.08`, clamped to 14..24%, so a humid store raises moisture.

## Grading

`apiaryStorageQuality` (`apiary-quality.ts:339`) maps moisture, floral purity, smoke taint,
temperature, humidity and days to a `HoneyGrade`, a loss percentage, a price multiplier, a
crystallization flag and issue strings. `honeyGrade` (`apiary-quality.ts`) is the single
grade authority: A needs ≤18.6% moisture, B ≤20%, C ≤22%, otherwise processing; residue or
smoke taint can force processing. Multipliers are 1 / 0.9 / 0.72 / 0.4.

## Settlement

`settledLotPriceCents` prices the honey lot from the persisted grade and quality. A caller
grade may only lower the state-derived grade, never upgrade it
(`registry-livestock-sales.ts` product sale).

## Observed outcome

Bottling from a humid store lowers the grade and the payable price; a premium label is not
honoured against the stored quality.
