# Stage 5 - Economics

Can plug cost, labour and lost-batch risk be reconciled against the established
crop's sale over two cycles under schema parity?

**Stage verdict: partially functional.** Technical cycle works; economic viability is
**not established**.

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Plug cost | `cells * costPerCellCents`, posted `seed`/`cash` (`raiseTransplants`) | source-verified | pass |
| Establishment value | bonus `establishmentBonusPct` (1.5-2.5%) x health x weather added to seed quality (`crop-completion.ts:994-1000`) | source-verified | pass |
| Stand value | batch health multiplies stand population, a far larger lever than the bonus (`crop-completion.ts:920-935`) | source-verified | pass |
| Lost-batch risk | disease pressure at Night reduces health; expiry/abandonment paths restore or drop batches (`advanceTransplantNight`, `restoreTransplantBatchAfterAbandonedPlanting`) | source-verified | pass |
| Labour/capacity | planting work order binds machinery/crew through the scheduler and can queue (`PLANTING_NOT_BOUND`) | source-verified | pass |
| Second cycle | a second batch in the same season draws new ids and the same cap logic (sequence high-water) | source-verified | pass |
| Schema parity | `plant_transplants` has a closed schema; `raise_transplants` uses the generated `manage`-style surface with `cropId`/`crop`/`crop_id` and `fieldId`/`field_id` admitted (`input-schema-fallbacks.json` + common keys) | source-verified | pass |
| Margin | no nursery/transplant enterprise budget or margin observation exists; costs and crop revenue are only in scattered ledger accounts | source-verified | **not established** |
| Fixed seed | no fixed-seed 365-day nursery run exists or was executed | not established | not verified |

## Trace

- Public tools: `raise_transplants`, `plant_transplants`, then normal
  `plant_field`/harvest/sale.
- Engine: `raiseTransplants`, `useTransplantBatch`, crop completion stand and bonus.
- Scheduler/Night: planting work order; nursery health at Night.
- Persisted state: batches, field markers, work orders.
- Ledger/NAV: plug cost expense; crop inventory and sale revenue.

## Economic result

- **Technical support:** the plug-to-established-crop loop is implemented, with a
  zero-health planting guard missing (F102-02).
- **Economic viability:** **not established.** No fixed-seed run and no margin view
  reconcile plug cost, labour, lost batches and the crop's sale. The establishment
  bonus alone is small; the real value is stand protection, which the audit cannot
  price without a run.
