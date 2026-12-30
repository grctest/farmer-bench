# Probe

## Scope

Sell an in-date and an expired finished lot under fixed `--seed 1` and compare cash and inventory.

## Probe design

Executed probe: [probes-current/probe-value-added.seed1.ts](probes-current/probe-value-added.seed1.ts); transcript: [probes-current/probe-value-added.seed1.out](probes-current/probe-value-added.seed1.out). It builds the real opening state with `createRun({ seed: '1' })` and drives the real dispatcher (`createSession` / `invokeTool`).

Seed-1 opening facts: cash 10,000,000 c; only herd `H-001` (layer); inventory `L-001..L-004` (diesel, ration, bedding, spare parts); no dairy herd. The probe therefore adds a synthetic raw milk lot (`L-PROBE-MILK-*`, 100 kg, catalog-value 4,189 c) and discloses that staging. The cheese line costs 9,000,000 c and was affordable without staging cash.

## In-date versus expired results

| Step | In-date batch (seed 1) | Expired batch (seed 1) |
|---|---|---|
| Line build | `OK`, −9,000,000 c, structure added | same line |
| Raw input | 100 kg milk, value 4,189 c | batch 2, day 2, 100 kg milk |
| Process | `OK`, 11 kg cheese, cost 87,000 c, value 91,189 c | `OK`, 11 kg cheese |
| Register price | 8,500 c/kg | 8,500 c/kg |
| Sale attempt | `sell_product` → `OK` | `sell_product` → `EXPIRED_PRODUCT`; `sell_direct` → `EXPIRED_PRODUCT` |
| Sale price / revenue | 8,500 c/kg / 93,500 c | 0 / 0 |
| Cash delta | **+93,500 c** | **0 c** |
| Inventory delta | finished lot removed | lot retained |
| Buyer standing | 50 → 52 | unchanged |
| Night pass | n/a | spoils lot, value 91,189 → 36,476 c |
| Disposal | n/a | `dispose_expired_finished_good` → `OK`, cash −2,500 c |

Additional probe checks:

- `sell_direct` in date: `OK`, 9,435 c/kg (8,500 × 1.11 direct premium at standing 50), gross 20,757 c, labour 99 c, cash +20,658 c.
- Quarantined raw milk (`quarantined: true`) at processing: `UNSOUND_LOT` — not laundered.
- `sell_product` with caller prices `999999` paid 8,500 c/kg and echoed all price args in `ignoredArgs`.
- `observation.sales.saleableLots` did not include the finished lot (default 4-lot id slice); `observation.valueAdded.finishedLots` did.

## Course correction from the pre-existing `probes/` directory

`probes/` was left untouched as required. Its `probe-value-added.seed1.ts` decommissions the newly built line to test `sell_structure`/`decommission_processing_line`, then tries to process on the decommissioned line, so the process step legitimately returns `NOT_FOUND`. That probe is not a valid end-to-end measurement of the current tree; the executed run in `probes-current/` keeps the line alive for the processing and sale stages.

## Evidence classes

- `runtime-probed` — all values in the table come from the seed-1 transcript.
- `source-verified` — line references for the same state transitions (e.g. `src/farmbench/engine/value-added-processing.ts:667-700, 945-1275, 1299-1410`).

## Status

- Outcome: **verified** — in-date cheese sale converts the published register price into cash; expired cheese is rejected with `EXPIRED_PRODUCT` and zero cash movement.

