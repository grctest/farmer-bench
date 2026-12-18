# Stage 8 - Settlement and evidence

**Status: partial.** A direct bunch sale really settles cash, inventory and buyer
standing, and caller prices never mint - but the premium net of labour is not reachable,
NAV moves only by the labour cost, and a fixed-seed 365-day flower year cannot be run
because observation fails at the first bunch lot.

Success criterion from the prompt: the honest run must show a non-zero cash or receivable
effect with a matching inventory debit; the forged run must be rejected with a named
reason and leave balances unchanged.

## Probe P8 (on top of P0) - honest vs forged, two seeds

```sh
bun -e "$(cat <<'EOF'
# ...P0...
const state = { ...run.state, structures: [...run.state.structures, cooler],
  inventory: [...run.state.inventory, mkLot('FL-DIFF', 65000)] };
const nav0 = computeNav(state).total;
const honest = createSession({ ...run, state });
const h = await invokeTool(honest, 'sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 10, lotId: 'FL-DIFF' });
const forged = createSession({ ...run, state });
const f = await invokeTool(forged, 'sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 10, lotId: 'FL-DIFF',
  priceCents: 999999, grade: 'florist_c', valueCents: 999999, premiumCents: 12345 });
for (const [label, s, r] of [['honest', honest, h], ['forged', forged, f]]) {
  console.log(label, JSON.stringify({ ok: r.ok, price: r.data?.priceCentsPerUnit, revenue: r.data?.revenueCents,
    labour: r.data?.labourCents, ignoredArgs: r.data?.ignoredArgs,
    cash: s.run.state.finance.cashCents, nav: computeNav(s.run.state).total,
    lotQty: s.run.state.inventory.find(l => l.id === 'FL-DIFF')?.quantity,
    standing: s.run.state.extendedSystems?.marketSalePaths?.counterpartyStanding }));
}
console.log('navOpening', nav0);
EOF
)"
```

## Observed (seed `1` and `2`, identical except as noted)

```
honest {"ok":true,"price":650,"revenue":6500,"labour":600,
        "cash":10005900,"nav":23075400,"lotQty":90,"standing":{"florist_direct":52}}
forged {"ok":true,"price":650,"revenue":6500,"labour":600,
        "ignoredArgs":["priceCents","grade","valueCents","premiumCents"],
        "cash":10005900,"nav":23075400,"lotQty":90,"standing":{"florist_direct":52}}
navOpening 23076000
```

Diff between the runs: **zero** in cash, receivables (none - cash sale), NAV, buyer
standing and inventory. The forged price/grade/value/premium are not rejected with an
error; they are ignored and echoed, which is the documented contract
(`ignoredArgs`).

Ledger delta of one honest sale: cash `+5,900c`, inventory `-10 bunches`, NAV `-600c`
(the labour debit), standing `50 -> 52` (`{"florist_direct":52}` persisted).

## Source symbols inspected

- `src/farmbench/tools/registry/market-channels.ts#sell_direct` - settlement at
  `:1192-1222` (channel quote -> `settledLotPriceCents`), sale at `:1258-1279`
  (`sellSpotLot` with `allowOrnamental: true`, `priceIsStateDerived: true`), labour
  `:1280-1305`, standing `:1307-1336`, ignored args `:924-932`, `:1370`.
- `src/farmbench/engine/markets.ts#sellSpotLot` (`:932-1039`) - a caller price settles
  only when `priceIsStateDerived`; otherwise the canonical lot quote wins
  (`:1032-1039`).
- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` (`:221-236`) - the price
  aliases the tools report as ignored.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`:476-718`) - the
  engine quote / book-value cap and grade ladder.
- `src/farmbench/engine/scoring.ts#computeNav` - NAV read used for the deltas.

## Evidence against a profitable 365-day florist year

- **Full-year replay not run** (compute constraint), and it is blocked anyway: the first
  flower bunch lot makes `get_observation` fail (stage 1), so a 365-day flower attempt
  cannot survive its first post-harvest round.
- The committed scripted-year artifact records all three reference seeds as unprofitable
  (-23,045,970 / -27,508,202 / -16,597,981 cents profit) per
  `lat.md/validity-evidence.md`; it is `committed-artifact` evidence, not a flower-specific
  result, and is cited rather than re-run.
- Within the probed loop: the premium contributes **0c** to cash/NAV for a booked bunch
  lot (stage 3), labour costs 600c per 10 bunches, and the only standing effect is the
  +2 ratchet (stage 6). So "florist premium net of labour" is negative by the labour cost
  alone on the direct channel.
- The parallel `settle_florist_demand` authority settles 10 bunches for 6,500c with no
  labour charge (and culls the remaining 90 bunches), so the two florist paths disagree
  about both price and cost (probe: seed 1 cap 249, seed 2 cap 211).

## Verdict for the stage

The sale is real, not cosmetic; the *lens* is not reachable: no premium net of labour, no
observable farm after harvest, and no year-long evidence path. That is a product-level
"not ready", not a mint defect.
