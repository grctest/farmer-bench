# Stage 5 - Bunching labour

**Status: works** - labour is a real cash debit - **with a detached wage literal**.

`directLabourCostCents` must post against cash as the real cost of cutting, bunching and
delivering, and `DIRECT_LABOUR_CENTS_PER_HOUR` must trace to a loaded wage rather than a
dead literal.

## Probe P5 (on top of P0)

```sh
bun -e "$(cat <<'EOF'
# ...P0...
const s = createSession({ ...run, state: { ...run.state, structures: [...run.state.structures, cooler],
  inventory: [...run.state.inventory, mkLot('FL-LAB', 65000)] } });
const before = s.run.state.finance.cashCents;
const n = s.run.state.ledger.postings.length;
const r = await invokeTool(s, 'sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 10, lotId: 'FL-LAB' });
console.log('LABOUR', JSON.stringify({ labourCents: r.data?.labourCents, revenue: r.data?.revenueCents,
  cashDelta: s.run.state.finance.cashCents - before,
  memos: s.run.state.ledger.postings.slice(n).map(p => p.memo) }));
EOF
)"
```

## Observed (seed `1` and `2`)

```
LABOUR {"labourCents":600,"revenue":6500,"cashDelta":5900,
        "memos":["Direct sale Direct florist buyer: cut_flowers",
                 "Direct-market labour: Direct florist buyer"]}
```

The 600c is `round(2 min/bunch x 10 bunches x 1800c/h / 60)`; the two postings are
balanced (cash debit for revenue, labour debit / cash credit for the cost).

## Source symbols inspected

- `src/farmbench/engine/direct-channels.ts#DIRECT_LABOUR_CENTS_PER_HOUR` (`:7`) = `1800`,
  documented as "published provisional".
- `src/farmbench/engine/direct-channels.ts#directLabourCostCents` (`:124-139`) -
  `round(minutes x quantity x hourly / 60)` with guards.
- `src/farmbench/tools/registry/market-channels.ts#sell_direct` - cash sufficiency check
  before settlement (`:982-992`, `:1247-1257`) and the labour ledger posting
  (`:1280-1305`; the livestock branch does the same at `:1065-1091`).
- `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_MACHINERY` (`:663-673`) -
  average wage 1,910c/h, benefits loading 12-15% - and `#loadedWageCentsPerHour`
  (`:675-685`) = 2,168c/h at the midpoint.
- `src/farmbench/engine/apiary-quality.ts#apiaryExtractionLabour` (`:250-267`) - a
  comparable labour charge does use `loadedWageCentsPerHour()`.
- `src/farmbench/engine/automation.ts:280` and
  `src/farmbench/tools/registry/diversification.ts:617` - the same 1,800c literal prices
  automation and agritourism labour.

## Defect (Medium)

`DIRECT_LABOUR_CENTS_PER_HOUR` is a hand-written 1,800c/h literal, 17% below the
calibrated loaded wage of 2,168c/h and unrelated to the farm's actual worker wages. The
bunching cost is under-priced and three enterprises share the stale literal. Fix: resolve
the loaded wage from `loadedWageCentsPerHour()` (or the bound worker's wage) with the
literal only as a documented fallback, and add a band tying the constant to the
calibrated wage.

## Note

Labour is charged per bunch sold as a flat cash cost; it consumes no crew hours and
creates no work order, so it does not interact with the scheduler's capacity. That is a
deliberate simplification but worth stating beside the scheduler-backed cut labour
(`postFlowerCutLabour`), which does consume operator hours.
