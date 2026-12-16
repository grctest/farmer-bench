# Stage 7 — Settlement diff

Question: does that changed decision land in cash, NAV or a different lot, yielding measurable ROI rather than net cost?

## What works

- A changed irrigation depth changes water volume and pumping cost, and irrigation energy is priced (`water-rights.ts#irrigationEnergyCostCents`), so the delta is in cash.
- A changed sale multiplier changes payable cents (≤1%) and the ledger memo records the signal (`market-advice.ts#adviceSaleMemo`).
- A blocked spray avoids product/labour cost; an allowed spray can protect yield.
- Sensor capital itself is NAV-neutral at purchase (scoring `sensors` bucket = catalog cost while in lifetime), so the A/B is not distorted by instant write-off.

## What is broken or missing

- The ROI sign is unmeasured: the information multipliers are small relative to purchase costs (e.g. a 24,000–60,000-cent subscription against a 1% price cap or a 0.25-bucket band change). No artifact computes paid-vs-unpaid cash/NAV delta (F2).

## Evidence

- Source-verified: `water-rights.ts`; `market-advice.ts`; `scoring.ts#sensorCapitalCents`.
