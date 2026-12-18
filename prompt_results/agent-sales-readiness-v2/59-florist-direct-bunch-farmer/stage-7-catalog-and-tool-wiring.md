# Stage 7 - Catalog and tool wiring

**Status: works.** The florist channels exist in the catalog and are routed by a live tool;
the cull outlet is the exception (it resolves but cannot settle - stage 2).

## Catalog facts (source-verified)

`src/farmbench/catalog/data/markets/markets.json`:

| Channel | Crop ids | Unit | Accepted grades | Capacity/day | Premium | Labour |
|---|---|---|---|---|---|---|
| `florist_direct` (`:101-116`) | `cut_flowers`, `sunflower_flowers` | `bunch` | `florist_a/b/c` | 2,400 | +18% | 2 min/bunch |
| `flower_cull` (`:118-132`) | `cut_flowers`, `sunflower_flowers` | `bunch` | `cull` | 900 | -60% | - |
| `oil_crush` (`:133-146`) | `sunflower` only | `lb` | - | 500,000 | +4% | 0.02 |

The `bunch` capacity unit and the `cut_flowers`/`sunflower_flowers` crop ids are real
catalog rows, not invented symbols. `florist_direct` declares no `requires_certification`.

## Tool wiring (source-verified)

- `src/farmbench/tools/registry.ts:81,172` - `marketChannelsToolEntries` is spread into
  `TOOL_REGISTRY`; `sell_direct` (order 78, domain `markets`, phase `M/A/E`) is the
  registered channel writer. `get_market_standing`, `appeal_contract_default`,
  `quote_custom_job` and `accept_custom_job` share the group (`market-channels.ts:265-1429`).
- `src/farmbench/tools/registry.ts:94,170` - `quotesToolEntries` registers
  `get_market_channels` (order 74.5), the read side of the same channels.
- Three distinct florist outlets exist:
  1. `sell_direct` on `florist_direct` (`market-channels.ts`),
  2. `settle_florist_demand` (`diversification.ts:597-640`),
  3. `sign_specialty_contract`/`settle_specialty_contract` with the
     `florist_recurring` programme (`specialty-contracts.ts:560-568, 997-1021`;
     `markets-specialty.ts:368, 807`).

## Probe P7 (on top of P0)

The stage-1 channel read is the wiring probe:

```sh
bun -e "$(cat <<'EOF'
# ...P0...
const s = createSession({ ...run, state: { ...run.state, structures: [...run.state.structures, cooler],
  inventory: [...run.state.inventory, mkLot('FL-WIRE', 65000)] } });
const ch = await invokeTool(s, 'get_market_channels', { cropId: 'cut_flowers' });
console.log(JSON.stringify(ch.data.channels.map(c => ({ id: c.id, unit: c.saleUnit,
  remaining: c.remainingCapacity, grades: c.accepted_grades, labour: c.labour_minutes_per_unit }))));
const sale = await invokeTool(s, 'sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 10, lotId: 'FL-WIRE' });
console.log(JSON.stringify({ ok: sale.ok, counterKey: sale.data?.counterKey, saleUnit: sale.data?.saleUnit }));
EOF
)"
```

## Observed (seed `1` and `2`)

```
[{"id":"florist_direct","unit":"bunch","remaining":2400,"grades":["florist_a","florist_b","florist_c"],"labour":2},
 {"id":"flower_cull","unit":"bunch","remaining":900,"grades":["cull"]}]
{"ok":true,"counterKey":"florist_direct:cut_flowers:bunch","saleUnit":"bunch"}
```

Ledger delta: +5,900c cash on the routed sale (same as stage 4).

## Notes

- `sell_spot` correctly refuses a flower crop with `NON_BUSHEL_LOT`
  (`markets-tool-sell-spot.ts:138-153`) but returns no `enablingTool`/redirect to
  `sell_direct`, so the agent must know the outlet from documentation.
- `sell_direct` refuses any flower lot unless a serviceable flower cooler exists
  (`market-channels.ts:797-814` through `flowerCoolingGate`), even for a lot that was never
  held. The cooler is buildable through `build_structure` (`flower_cooler` branch in
  `structures.ts`). Harvest applies the same gate, so a real run needs the cooler anyway -
  but the sale gate is stricter than the "holding" wording in `lat.md/flowers.md`.
- `schedule_delivery` has no receiving band for either florist channel, so a bunch
  delivery falls back to elevator capacity and is booked in bushels (stage 6).
