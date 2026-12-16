# Stage 1 — Orientation

Question: do observation tools surface quantities and money fields with their units before any conversion?

## What works

- Inventory rows carry `productId`, `quantity`, `unit` and `valueCents`, and the observation/inventory reads project them with units (source-verified, `observe.ts` and the inventory tool slice).
- Market quotes are unit-aware through `src/farmbench/engine/markets.ts#marketPriceUnit`, and sale paths reject a lot whose booked unit differs from the crop quote unit (bushel-only gates).
- The glossary distinguishes bushel, pound, bunch and kilogram.

## What is broken or missing

- Mass units are displayed with a fractional quantity while the invariant insists on an integer (Stage 6), so the unit display is honest but the storage contract is not.

## Evidence

- Source-verified: `observe.ts` inventory slice; `markets.ts#marketPriceUnit`.
