# Stage 1 — Orientation

Question: does `buildObservation` surface machine condition, book value and resale estimate before a
sale?

## What works

- **source-verified** Machinery observation exposes each machine with condition, engine hours, resale value and related fields (`src/farmbench/engine/observe.ts:2449`, `:3135`).
- **source-verified** The machinery market read publishes `saleQuoteCents: machineSaleQuoteCents(machine)` (`src/farmbench/tools/registry/machinery.ts:824`), which is the same quote the sale uses.
- **source-verified** The sale result reports `fullConditionValueCents`, `conditionAppliedCents`, `ageYears`, `gainCents`/`lossCents` and the commission/transport split (`machinery.ts:1600-1620`).
- **source-verified** Leased, pledged and in-use states are visible through machine fields, lien status and work-order bindings.

## What is missing for an agent

- **source-verified** The observation does not show the net proceeds (quote minus 3% commission and flat transport) before the sale; only the gross quote is published in the market read.
- **source-verified** Book value per machine is not shown; `machineBookValueCents` needs the equipment ledger balance.

Fix: publish net-of-fees proceeds and per-machine book value in the machinery readout.
