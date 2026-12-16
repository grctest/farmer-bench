# Stage 3 - Feedstock

- Status: **advisory-only** (flat output; no feedstock debit).
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue` feedstock read (`:1222-1225`), `DIGESTATE_KG_PER_HEAD_PER_SEASON` (291), `BIOGAS_REVENUE_IS_FLAT` (300), `src/farmbench/engine/manure-storage.ts#removeManureFromPool`.

## What works

At settlement the engine reads total herd head and derives `digestateKg = max(1, head × 10)`, reporting `feedstockHead` and the digestate value/cost. Herd size therefore changes the digestate coproduct quantity.

## What is broken

- No manure moves into the digester in state: the settlement does not debit a manure pool, storage volume or inventory feedstock; `feedstockHead` is a readout.
- Annual revenue is `DIGESTER_ANNUAL_REVENUE_CENTS` (1,000,000 c), independent of herd size or feedstock; `BIOGAS_REVENUE_IS_FLAT` is true and published in the result.
- Selling the herd after construction leaves revenue unchanged (head only affects digestate kg).

## Fix

If herd-linked output is intended, scale revenue by a bounded head factor and debit the manure pool at settlement; otherwise keep the flat contract and label the digester as a fixed-rent asset (current behaviour, but state it in the tool description).
