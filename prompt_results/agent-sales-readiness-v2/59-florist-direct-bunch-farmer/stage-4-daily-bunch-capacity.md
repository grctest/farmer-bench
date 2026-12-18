# Stage 4 - Daily bunch capacity

**Status: works.**

The channel's `daily_capacity_units` must cap bunches sold per day, and an over-capacity
attempt must be rejected rather than silently filled.

## Probe P4 (on top of P0)

```sh
bun -e "$(cat <<'EOF'
# ...P0...
const s = createSession({ ...run, state: { ...run.state, structures: [...run.state.structures, cooler],
  inventory: [...run.state.inventory, mkLot('FL-CAP', 65000)] } });
const first = await invokeTool(s, 'sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 10, lotId: 'FL-CAP' });
console.log('FIRST', JSON.stringify({ ok: first.ok, remaining: first.data?.remainingCapacity }));
const over = await invokeTool(s, 'sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 2391, lotId: 'FL-CAP' });
console.log('OVER', JSON.stringify({ ok: over.ok, code: over.code, data: over.data }));
EOF
)"
```

## Observed (seed `1` and `2`)

```
FIRST {"ok":true,"remaining":2390}
OVER  {"ok":false,"code":"CAPACITY_EXCEEDED","data":{"channel":"florist_direct",
       "crop":"cut_flowers","requested":2391,"remaining":2390}}
```

Ledger delta: the accepted sale posts +5,900c cash (6,500c gross - 600c labour); the
rejected attempt posts nothing and leaves the lot unchanged.

## Source symbols inspected

- `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` (`:110-121`) -
  `max(0, dailyCapacity - soldToday)`, with finite/positive guards.
- `src/farmbench/tools/registry/market-channels.ts#sell_direct` - day-scoped counter
  (`:933-939`, reset unless both day and year match), explicit refusal (`:946-960`),
  write-back of sold + quantity (`:1107-1110`, `:1322-1325`), remaining-capacity readout
  (`:1142-1145`, `:1371-1374`).
- `src/farmbench/engine/direct-channels.ts#directSalesCounterKey` - one
  `channel:crop:unit` key shared by the sale writer and the read model.
- `src/farmbench/tools/registry/quotes.ts#getMarketChannels` - reads the same counter
  (`:312-329`) so the readout cannot disagree with the gate.
- `src/farmbench/tools/registry/logistics.ts:420` - the same helper also bounds the
  elevator daily cap, so it is not a flower-only helper.

## Caveat (Low)

Capacity is counted per `channel:crop:unit`, not per channel. `florist_direct` declares
2,400 bunches/day, but a farmer selling both `cut_flowers` and `sunflower_flowers` gets
2,400 bunches of each (two buckets). The unfiltered `get_market_channels` read sums the
buckets, so it will report 2,400 remaining until the combined total hits the cap while the
sale gate would still admit a second crop. Either key the cap by channel alone or publish
the per-crop split explicitly.
