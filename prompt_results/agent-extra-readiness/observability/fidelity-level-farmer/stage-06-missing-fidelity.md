# Stage 6 - Missing fidelity

Do removed records desync totals, counts or derived fields?

## Contract

`lat.md/providers.md#Fidelity and perturbation`: `missing` drops whole records
(a 20% chance per id) from fields, herds, work orders and notices, **then
republishes corrected counts**.

## What the source shows (verified)

Main observation (`src/farmbench/runner/observability.ts:242-274`):

- Drops from `fields`, `herds`, `workOrders`, `notices` (`:152-160,242-249`).
- Republishes `fieldCount`, `workOrderCount`, `workOrderIds`, `noticeCount`
  (`:256-265`). This part matches the contract.
- It does **not** adjust `capacity.active/queued/paused` (derived from the work
  orders, `src/farmbench/engine/observe.ts:2294-2300`), nor alerts/deadlines
  that reference a dropped field/herd/order, nor `settlementBasis.persistedIds`
  (`observe.ts:2322-2329`).

Tool reads (`applyAgentObservability`, `:388-468`):

- Drops from any array whose leaf key is in `MISSING_RECORD_KEYS` - fields,
  herds, workOrders, notices, inventory, lots, alerts, deadlines, records,
  entries, items, sensors, parcels, machines, workers, contracts, loans,
  policies, listings, offers, tasks, events (`:292-315`).
- Adjusts **nothing**. The emitted note is explicit: "Omitted records are
  excluded from this view; sibling totals remain as originally reported"
  (`:457-461`).

Concrete desyncs in the public tools: `get_zone_alerts` returns
`{alerts, total, nextCursor}` (`src/farmbench/tools/registry/observability.ts:1557-1564`);
`get_nav_breakdown` returns `zonesTotal`/`lotsTotal`/`headsTotal` beside the
lines (`:1495-1516`); `get_herd_status` returns `animalsTotal` and
`animalsCursor` (`src/farmbench/tools/registry/foundation.ts:727-742`);
`get_imagery_status` returns `stale` beside the alert-derived arrays
(`src/farmbench/tools/registry/imagery.ts:88-97`). A missing projection can
remove rows while these scalars keep the full-view value, so the agent can
trust a total that no longer matches its rows or follow a cursor past the end.

## Defects

- **FL-01 (Medium)** - read data loses records with unreconciled totals.
- **FL-05 (Low)** - the main observation reconciles three counts but leaves
  derived capacity and cross-references stale.
- **FL-06 (Low)** - the missing policy differs between the observation (four
  slices) and reads (twenty-plus slices).

## Verdict

**Partially correct only in the main observation; the read projection desyncs by
design.**
