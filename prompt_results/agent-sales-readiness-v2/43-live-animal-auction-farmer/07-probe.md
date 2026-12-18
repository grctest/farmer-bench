# Stage 7 — Fixed-seed probes

All probes were executed in this checkout on 2026-12-18 with `bun -e` (Bun 1.4.5) against
`createRun({seed:'1'})` / `createSession` / `invokeTool`, or against the pure engine helper where the
tool path cannot reach the branch. **No test suite, golden test, or benchmark run was executed**; the
operator forbids it for compute reasons. Every probe below is a single-run, short-lived process.

Opening state on seed 1: layer herd `H-001`, 60 head, 48,000c value, cash 10,000,000c, morning day 1.

## Probe 1 — reserve-met auction (dispatcher)

```ts
const run = await createRun({ seed: '1' });
const session = createSession(run);
const env = await invokeTool(session, 'manage_livestock', {
  action: 'auction', herdId: 'H-001', headCount: 1,
  reserveCentsPerHead: 999999, commissionBps: 1, shrinkPct: 0,
  yardageCentsPerHead: 0, bidSpreadFraction: 1,
});
```

Observed:

```
ok true, code OK
sold true, buyerId buyer-b, winningBidCentsPerHead 538
gross 538, commission 11, shrink 13, fee 161, spread 13, net 353
settlement { gross 538, commission 11, yardage 150, fee 161, shrink 13, spread 13, net 353 }
valueRemovedCents 800, transportScore 75, appliedBidSpreadFraction 0.136
feeSchedule { commissionBps: 200, yardageCentsPerHead: 150 }
ignoredArgs [bidSpreadFraction, reserveCentsPerHead, commissionBps, yardageCentsPerHead, shrinkPct]
cash 10,000,000 -> 10,000,353 ; herd 60 -> 59 ; herd value 48,000 -> 47,200
```

Interpretation: the sale is real; **every caller override, including a 999,999c reserve, is ignored**;
the reserve that was actually used is invisible in the result.

## Probe 2 — NAV / cash reconciliation (dispatcher)

Same call with no overrides:

```
code OK
cashDelta +353
navDelta  -447
valueRemovedCents 800
netCents 353
```

`NAV delta = net proceeds − book value removed = 353 − 800 = −447`, exactly the `losses` leg posted by
`livestockSaleBookValueEntries`. NAV moves once; cash and the herd move together.

## Probe 3 — reserve-failed auction

**Through the tool: not reproducible** (see Probe 4). The branch body was exercised directly:

```ts
auctionSale({ head: 1, bids: [{ bidderId:'buyer-a', priceCentsPerHead: 100 }],
  reserveCentsPerHead: 200, commissionBps: 200, yardageCentsPerHead: 150, shrinkPct: 2.5 })
```

```
{sold:false, winningBidCentsPerHead:100, buyerId:null, grossCents:0, commissionCents:0,
 shrinkCents:0, feeCents:0, spreadCents:0, netCents:0, settlement:null, reason:'RESERVE_NOT_MET'}
```

The tool would wrap this in `AUCTION_UNSOLD` with unchanged state (`registry-livestock-depth.ts:433-439`)
— no loss, no fee, no notice.

## Probe 4 — multi-seed reachability sweep

Eight fresh runs, seeds `'1'..'8'`, one head each:

| seed | code | sold | winning c/head | net c | spread | cash delta |
|---|---|---|---|---|---|---|
| 1 | OK | true | 538 | 353 | 0.136 | +353 |
| 2 | OK | true | 538 | 353 | 0.136 | +353 |
| 3 | OK | true | 520 | 337 | 0.136 | +337 |
| 4 | OK | true | 494 | 312 | 0.136 | +312 |
| 5 | OK | true | 523 | 340 | 0.136 | +340 |
| 6 | OK | true | 539 | 354 | 0.136 | +354 |
| 7 | OK | true | 519 | 336 | 0.136 | +336 |
| 8 | OK | true | 519 | 336 | 0.136 | +336 |

8/8 sold. This matches the closed-form bound in [06-reserve-failure.md](06-reserve-failure.md): the
worst draw is `0.92 × base`, the reserve is `0.85 × base`.

## Probe 5 — buyer standing and notices (dispatcher)

Before/after the auction: `state.reputation.counterparties` identical (all scores 50, `lastReason
'no history'`), `extendedSystems.marketSalePaths` `null` before and after, notice count delta `0`.
Contrast: `sellLivestock` ends with `recordSaleReputation(..., 'livestock_buyer', netRevenueCents)`
(`registry-livestock.ts:2986`).

## Probe 6 — the only reachable auction quote

```
get_auction_quote {} ->
{kind:'livestock', head:1, referenceCentsPerHead:111840,
 bids:[{buyer-a,107366},{buyer-b,111840},{buyer-c,116314}],
 fees:{commissionBps:200, yardageCentsPerHead:150},
 enablingTool:'cull_livestock'}
```

`get_auction_quote {speciesId:'layer', head:1}` and `{machineId:'M-001'}` are both rejected with
`must NOT have additional properties`; the exported schema allows only
`days/fromDay/limit/toDay/yearIndex/zone_id`. The same seed/state's live layer auction above cleared at
538c, versus this 111,840c dairy-cow default.

## Probe 7 — low-value hammer becomes a harness error

```ts
auctionSale({ head:1, bids:[{bidderId:'buyer-a', priceCentsPerHead:100}],
  reserveCentsPerHead:0, commissionBps:200, yardageCentsPerHead:150, shrinkPct:2.5 })
```

throws `RangeError: cull settlement proceeds are unsafe`; `classifyToolError(error)` returns
`{code:'HARNESS_ERROR', message:'cull settlement proceeds are unsafe', harness:true}`. Any hammer below
roughly 158c/head (after 2% commission, 2.5% shrink and 150c yardage) hits this.

## Probe 8 — orientation reads

`get_observation {}` → 68,349 bytes, no `"auction"`. `get_livestock_guide {}` → 2,223 bytes, no
`"auction"`. `get_herd_status {herd_id:'H-001'}` → no `"auction"`, no `"bid"` (it does contain the
unrelated word `reserve` from feed/water reserves).

## Reproducibility notes

- Deterministic: every probe above is a pure function of seed 1 and the opening state; reruns in the
  same checkout gave identical values.
- No files outside the result folder were written by any probe.
