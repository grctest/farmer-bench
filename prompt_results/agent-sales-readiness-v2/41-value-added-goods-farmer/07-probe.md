# Stage 7 — Probe: in-date vs expired under `--seed 1`

## How the probe runs

`probes/probe-value-added.seed1.ts`, from the repo root:

```
bun run prompt_results/agent-sales-readiness-v2/41-value-added-goods-farmer/probes/probe-value-added.seed1.ts
```

It is a fixed-seed dispatcher probe, not a test and not a scored run:

- `createRun({ seed: '1' })` builds the real opening farm from the real catalog;
- `createSession(run)` + `invokeTool(session, …)` drive the real dispatcher and guards;
- a synthetic raw milk lot (`productId: 'milk'`, `unit: 'kg'`, 50c/kg) stands in for the collect path,
  which mints exactly that shape at `registry-livestock.ts:1589-1930`;
- clock advance is the pure `advancePhase` function, not a full engine tick (no settlement is skipped:
  the expiry and disposal logic under test reads only the clock and state).

Full output: `probes/probe-value-added.seed1.out`. A second run on the same seed diffed byte-identical
(`DETERMINISTIC_REPEAT_MATCH`), matching the seed-addressed determinism in
`lat.md/simulation.md` § *Determinism*.

## Observed results

### Build and process (morning, day 1)

| Step | Result |
|---|---|
| `build_processing_line {kind:'cheese'}` | `OK`, line `VAL-cheese-0-1-1`, cash `−9,000,000c`, 7 structures, 1 NAV line |
| `process_value_added_batch` on 240 kg milk | `OK`, batch `VAL-BATCH-1`: 120 kg processed (capacity), output 13.2 kg, cost 104,400c, source value 6,000c, output value 110,400c, 120 kg source left, 0 kg capacity left |
| `get_value_added_status` | 1 line, 8 profiles, finished lot price 8,500c/kg, expected revenue 112,200c, 60 shelf days, 0% spoilage |

### In-date sale

```
code OK · priceCentsPerKg 8500 · revenueCents 112200 · cashDelta 112200
ignoredArgs ["priceCentsPerKg","grade"] · buyer standing 50 → 52
```

The published register price is exactly what posted to cash, and buyer standing moved.

### Observation of the same lot

```
bounded sales keys: ["credentials"]           (saleableLots pruned)
unbounded saleable lot ids: L-001..L-004      (4-row cap; VAL-LOT sorts last)
finished-lot row when isolated:
  enablingTool sell_spot · base 8500 · netQuote 8500 · spotQuote 0
```

At Evening, `sell_spot` on the finished good returned `INVALID_SALE`,
`reason: no current spot quote is available`, with zero cash and inventory change.

### Expired sale (day 63, 60-day shelf life)

```
sell_product  → EXPIRED_PRODUCT (rejected), cashDelta 0
dispose (before Night) → PRECONDITION_FAILED, batch.spoiled false
Night pass    → batch.spoiled true, lot value 110,400 → 44,160
dispose (after Night)  → OK, cashDelta −2,500, writtenOff 44,160, lot and batch gone
```

The in-date and expired sales differ by the whole 112,200c revenue; the expired lot can only be
destroyed at a 2,500c cost.

### Quarantine laundering (day 63)

A milk lot stamped `quarantined: true` (the dairy-spill shape,
`dairy-operations.ts#createDairyProductSpill`):

```
process_value_added_batch → OK
output lot quarantined?  false
sell_product → OK, cashDelta +112,200
```

## Limitations

- One probe session, seed 1, no live provider, no full 365-day engine run. The full-year argument is
  code-path evidence ([08-settlement-and-evidence.md](08-settlement-and-evidence.md)).
- The raw milk lot is injected rather than milked from a herd; the collect path that mints it is
  cited above and was not executed.
