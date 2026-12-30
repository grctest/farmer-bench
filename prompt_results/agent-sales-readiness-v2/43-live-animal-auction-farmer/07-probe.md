# Probe

## Scope

Run a reserve-met and a reserve-failed auction under `--seed 1`; compare cash and herd.

## Verdict

The reserve-met probe runs and shows a real, balanced settlement. The reserve-failed probe
cannot be driven through the public tool: the caller's reserve is ignored and the engine
reserve is always met. A direct engine call proves the `RESERVE_NOT_MET` branch exists but
returns zero money and no state change; the tool-level `AUCTION_UNSOLD` branch returns the
input state untouched.

## Probe harness

All probes ran from the repo root with Bun against the current tree:

```ts
import { createRun, navSnapshot } from './src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from './src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
```

The starter state for `seed: '1'` is `yearIndex 0, day 1, phase morning`, cash
`10,000,000¢`, NAV `22,137,700¢`, one herd `H-001` (layer, 60 head, value `48,000¢`).

## Probe A — reserve met (public tool)

```json
invokeTool(session, 'manage_livestock',
  { action: 'auction', herdId: 'H-001', headCount: 1 })
```

Result:

```json
{"ok":true,"code":"OK","sold":true,"winning":538,"gross":538,
 "commission":11,"shrink":13,"fee":161,"net":353,"valueRemoved":800,
 "spread":0.136,"ignored":[]}
```

| Measure | Before | After | Delta |
|---|---|---|---|
| cash | 10,000,000 | 10,000,353 | **+353** |
| NAV | 22,137,700 | 22,137,933 | **+233** |
| herd head | 60 | 59 | −1 |
| herd book value | 48,000 | 47,200 | −800 |

Ledger posting `POST-000002` (`Auction layer x1`): cash debit 353, livestock credit 800,
losses debit 447 — balanced.

## Probe B — attempt to force reserve failure (public tool)

```json
invokeTool(session, 'manage_livestock',
  { action: 'auction', herdId: 'H-001', headCount: 1,
    reserveCentsPerHead: 999999999, commissionBps: 9999, shrinkPct: 99 })
```

Result:

```json
{"ok":true,"code":"OK","sold":true,"net":355,"cashDelta":355,
 "ignored":["reserveCentsPerHead","commissionBps","shrinkPct"]}
```

The animal sold anyway (the +2¢ vs Probe A is the repeat-seller loyalty commission
discount), proving the caller reserve is ignored and the engine reserve cannot be missed.

## Probe C — engine branch directly

```ts
auctionSale({ head: 1, bids: [{bidderId:'buyer-a', priceCentsPerHead: 100}],
              reserveCentsPerHead: 200, commissionBps: 200,
              shrinkPct: 2.5, yardageCentsPerHead: 150 })
```

```json
{"sold":false,"head":1,"winningBidCentsPerHead":100,"buyerId":null,
 "grossCents":0,"commissionCents":0,"shrinkCents":0,"feeCents":0,
 "spreadCents":0,"netCents":0,"settlement":null,"reason":"RESERVE_NOT_MET"}
```

No loss is represented in the engine result, and the tool path returns this with no state
change (see [06-reserve-failure.md](06-reserve-failure.md)).

## Probe D — full-herd sale

`headCount: 60` sold the whole herd: `code: "OK"`, `net: 21172`, and afterwards
`state.livestock.length === 0`, `movements: null`, no notice. The sale leaves only the
ledger memo.

## Probe E — 365-day tick (blocked)

A full-year `endPhase` loop under `seed 1` was attempted after a 5-head auction; it ran at
roughly 1.9 s per tick (~46 minutes for 1,460 ticks) and was stopped by the run timeout
before completion. No year-end value was captured from that long probe. The short-horizon
facts that the auction settlement is not reversed are established by the immediate posting
and the ledger/NAV delta in Probe A; the year-long persistence is recorded as an
incomplete probe, not a pass.

## Totals

- reserve-met sale: **real** (cash +353, NAV +233, herd −1 head)
- reserve-failed sale: **not reachable** through the public tool; no loss recorded when it
  is reached in the engine
- full-herd sale: **no persisted movement/notice**
