# Stage 8 - Settlement and evidence: does fixed-seed value actually land?

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables,
NAV or buyer standing, or is the mechanic cosmetic?

**Stage verdict: PARTIAL.** Every co-op leg that runs posts real double-entry moves and updates
cash, equity, NAV and standing - nothing here is a notice-only mechanic except the year-end
patronage branch and the nightly `COOP_STATUS` notice. What does *not* land: the documented day-365
patronage distribution, the unpaid-check exposure, and any post-failure membership consequence.

**Scope of evidence:** no full 365-day scored season was run (compute reasons); no provider was
invoked. The season-level claims below are traced from the Night call chain plus one-day probes on
seed `1`. A 365-day replay was not necessary to prove the reachability claims because each one is a
branch condition that does not change with the day: `eligible = delivered - patronized` is zero after
every delivery, and `coop !== undefined` stays true after failure.

## The 365-day loop as the engine actually runs it

| When | What happens | Authority |
|---|---|---|
| Day 1, M/A/E | `join_coop` buys shares: `coop_equity`/`cash`, `equityCents`, NAV at 85% | `finance.ts:2128-2215`; `coop.ts:129` |
| Day 30, Night | `scheduleEngineCoopCapitalCall` issues `COOPCALL-ENGINE-<year>`, 10% of equity, due +14 | `coop-system.ts:119-145`; `lending-night.ts:115` |
| Day 44, Night | `settleDueCoopCapitalCalls` pays cash into equity (or defers 7 days) | `coop-system.ts:502-627`; `lending-night.ts:116` |
| Day 44+7n | after 3 deferrals, `settleOverdueCoopCalls` defaults the call: 5% equity write-down, -10 standing, payable | `coop-system.ts:417-437,206-315` |
| Any harvest day | `deliver_to_coop` sells grain and splits patronage into cash + equity | `community.ts:511-875` |
| Day 365, Night | `patronageNight` (no eligible volume), then `scheduleEngineCoopFailure` + `writeDownCoopFailure` if defaulted, then the tax audit | `transfers-night.ts:62`; `lending-night.ts:118-119`; `finance-system.ts:155-172` |
| Any phase | `record_coop_failure` files a failure marker that the same Night settles | `finance.ts:2494`; `coop-system.ts:630` |

## What lands where (source-verified + probed)

| Channel | Lands? | Evidence |
|---|---|---|
| Cash (grain sale) | yes | 100 bu at 460c -> cash +46,000 |
| Cash patronage (half) | yes | +250 posted to `cash`/`coop_patronage` |
| Equity patronage (half) | yes, in `coop_equity` and NAV at 85% | equity +250, bucket +213 |
| Capital call | yes, real cash out and equity in | cash -10,000, equity +10,000, NAV -1,500 |
| Failure write-down | yes, asset and NAV | equity/ledger 110,000 -> 0, bucket -> 0 |
| Buyer standing (`coop_contract`) | yes | delivery standing 70 -> 72, band read from the blended score |
| Neighbour standing (`neighbour-coop`) | yes | +2 per on-time delivery, -15 on failure |
| Receivables from co-op unpaid checks | **no writer** | `coop_unpaid_check_<year>` read at `coop-system.ts:648`, never written |
| Day-365 patronage distribution | **no volume can reach it** | `delivered == patronized` from `community.ts:820-823` |
| Post-failure membership consequence | **not enforced** | `failedYearIndex` never read |

## Probe catalogue (runtime-probed, `--seed 1`, public dispatcher)

Each probe creates a run with `createRun({seed:'1'})`, a session with `createSession(run)`, and
invokes public tools through `invokeTool`. Staged-input probes injected an inventory lot or a
scheduled delivery row into `session.run.state` before the call - exactly the shapes
`harvestToInventory` and `schedule_delivery` write (`logistics.ts:717-727`) - because the opening
farm has no grain lot. No engine code was modified.

### Probe 1 - membership, call and failure in one day

```ts
const run = await createRun({ seed: '1' });
const session = createSession(run);
await invokeTool(session, 'join_coop', { shares: 1 });
await invokeTool(session, 'schedule_coop_capital_call', { callPct: 0.5, dueDay: 1 });
await invokeTool(session, 'coop_capital_call', {});
await invokeTool(session, 'record_coop_failure', { yearIndex: 7 });
for (let i = 0; i < 3; i += 1) await invokeTool(session, 'end_phase', {});
```

Observed:

```
after join : cash 9,900,000  equity 100,000  NAV 22,496,000  coopBucket 85,000
after call : cash 9,890,000  equity 110,000  NAV 22,494,500  coopBucket 93,500
failure    : equity 0  ledgerEquity 0  shares 0  failedYearIndex 0  coopBucket 0
             NAV 22,309,411
notice     : COOP_FAILURE "110000c written down (exposure 110000c, unpaid checks 0c);
             advisory member loss 110000c; enablingTool join_coop"
```

### Probe 2 - delivery split (staged 100-bu corn lot)

```ts
session.run = { ...session.run, state: { ...session.run.state, inventory: [
  ...session.run.state.inventory,
  { id: 'L-PROBE-CORN', productId: 'corn', quantity: 100, unit: 'bu',
    valueCents: 50_000, grade: 'US No. 1' },
] } };
const delivery = await invokeTool(session, 'deliver_to_coop',
  { lotId: 'L-PROBE-CORN', bushels: 100 });
```

Observed:

```
priceCentsPerBu 460, conformingBushels 100
patronageCents {cashCents:250, equityCents:250, totalCents:500}
cash 9,900,000 -> 9,946,250 ; equity 100,000 -> 100,250 ; bucket 85,000 -> 85,213
coop_patronage income 500 ; deliveredBushels 100 ; patronizedBushels 100
```

### Probe 3 - booking versus delivery capacity (staged delivery row)

```ts
// scheduled: { id:'DEL-PROBE-1', kind:'delivery', rankedBuyerId:'coop_contract',
//              productId:'coop_contract', quantity:3000, unit:'bu',
//              dueDay:1, dueYearIndex:0, amountCents:null }
await invokeTool(session, 'deliver_to_coop', { lotId: 'L-PROBE-CORN', bushels: 2_500 });
await invokeTool(session, 'deliver_to_coop', { lotId: 'L-PROBE-CORN', bushels: 1_000 });
```

Observed:

```
deliver 2500 with a 3000 booking -> SLOT_FULL
  {buyer:"coop_contract", booked:3000, bushels:2500, capacityBu:4000}
deliver 1000 with a 3000 booking -> OK
  {bookingCleared:"DEL-PROBE-1", clearanceBu:1000, patronage:{2500,2500,5000}}
scheduled-after: []
```

Also observed: `schedule_delivery` reports `capacityBu: 6000` for `coop_contract`
(`src/farmbench/catalog/data/grain-handling/receiving.json:16-19`) while `deliver_to_coop` uses
`4000` (`src/farmbench/catalog/data/markets/markets.json:43-61`).

### Probe 4 - post-leave and post-failure operability, repeat calls

```
leave_coop -> OK {forfeitedEquityCents:100000, retainedEquityCents:0}, shares 0
deliver_to_coop after leave -> OK, patronage {250,250,500}, equity 250, shares 0
join_coop during cooldown -> COOP_REJOIN_COOLDOWN (30 days, enablingTool get_coop_equity)

after failure:
deliver_to_coop -> OK, patronage {250,250,500}, equity 250
schedule_coop_capital_call -> OK {callCents:25, dueDay:16}
coop_capital_call -> OK, equity 275

repeat schedule+pay in one year (before any failure):
cycle 1 -> equity 110,000 cash 9,890,000
cycle 2 -> equity 121,000 cash 9,879,000
cycle 3 -> equity 133,100 cash 9,866,900
```

## Findings

### S1 [High] The co-op delivery booking seam double-counts capacity
`deliver_to_coop` (`community.ts:631-663`) sums every same-day co-op booking's full quantity into
`bookedCoopBu` and then requires `bookedCoopBu + bushels <= capacityBu`. The booking being fulfilled
is itself in that sum, so a booking of B can only be delivered if `2B <= 4000` (probe 3: 3,000-bu
booking, 2,500-bu delivery -> `SLOT_FULL`). `schedule_delivery` authorises up to the 6,000-bu
receiving band, so a booking above 4,000 locks the day out completely. The post-check
`booking = coopBookings.find(quantity >= bushels)` then shows the booking was always meant to be
consumed, not counted as occupancy.
**Fix:** compute occupancy from bookings *other than* the one being consumed (`bookedCoopBu -
booking.quantity`), or check `bushels <= booking.quantity` and `bookedOther + bushels <= capacity`;
use `receivingCapacityBu(catalog, 'coop_contract')` as the single capacity authority.

### S2 [Medium] A partial delivery consumes the whole booking
Probe 3: a 1,000-bu delivery cleared a 3,000-bu booking (`bookingCleared: DEL-PROBE-1`,
`scheduled-after: []`). `community.ts:660-663,805-808` removes the booking by id without decrementing
its quantity; the remaining 2,000 bu reservation silently disappears (and the miss marker is only
reduced by `clearanceBu`).
**Fix:** decrement `booking.quantity` by the delivered bushels and remove the row only at zero.

### S3 [Medium] The day-365 patronage distribution is unreachable
See [04-night-posting.md](04-night-posting.md) N1. Delivery marks bushels patronized
(`community.ts:820-823`), so `patronageNight` (`transfers-night.ts:81-85`) always sees zero eligible
bushels and only stamps `lastPatronageYearIndex`.
**Fix:** one authority - either pay at delivery and delete the year-end branch, or stop
patronizing at delivery and settle at year end.

### S4 [Medium] Failed / departed membership is not enforced
See [06-failure.md](06-failure.md) F1 and [05-capital-calls.md](05-capital-calls.md) C2. Probes show
delivery, patronage, scheduling and paying all continue with zero shares after a failure or
departure; `failedYearIndex` has no reader.
**Fix:** a membership gate on the four mutating tools plus cancellation of scheduled calls on
failure/departure.

### S5 [Medium] One call per year is not enforced
See [05-capital-calls.md](05-capital-calls.md) C1. Three calls were paid in one year.
**Fix:** persist a per-year paid marker and refuse a second call.

### S6 [Medium] The equity half is taxed at receipt
See [04-night-posting.md](04-night-posting.md) N2. Both legs credit `coop_patronage`, which is in
`TAX_INCOME_ACCOUNTS` (`tax.ts:115-122`).
**Fix:** confirm intent; if cash-only, post the equity leg to a non-income account, otherwise
document and disclose it.

### S7 [Low] NAV basis label and haircut authority disagree
See [03-nav-haircut.md](03-nav-haircut.md) H1.

### S8 [Low] Orientation hints and schema mismatches
See [01-orientation.md](01-orientation.md) O1-O6 and [07-tools.md](07-tools.md) T1-T5.

## Is the mechanic cosmetic?

No, but it is thin and partly inert. The cash, equity, NAV and standing effects are real postings
with real state (probes 1-2), and the failure write-down is a genuine asset loss (probe 1). The
cosmetic parts are: the day-365 patronage branch, the nightly `COOP_STATUS` notice, the
unpaid-check exposure, and the failed/departed membership flags. At the published 5c/bu rate the
whole patronage stream is roughly 1% of grain revenue, so the co-op is a small economic lever, not
a path to profit - which is consistent with the prompt's narrow lens but worth stating for ranking.
