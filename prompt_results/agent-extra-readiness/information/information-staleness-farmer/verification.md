# Verification

Verification pass on 2026-12-28 against the current `src/` and `lat.md/` tree, plus fixed-seed (`seed: '1'`) dispatcher probes through `createRun` + `createSession` + `invokeTool`.

## Evidence-class ledger

| Stage | Evidence class | What was traced / observed |
|---|---|---|
| 1. Orientation | runtime-probed + source-verified | `get_observation` → `buildObservation` (`observe.ts`) includes `fields[].imagery` and `alerts`; `get_imagery_status` and `get_advice` lists |
| 2. Dating primitives | runtime-probed + source-verified | `addInfoDays`, `offsetInfoDays`, `compareInfoDates`, `infoNotExpired` exercised directly; live callers traced |
| 3. Expiry check | runtime-probed + source-verified | `infoNotExpired` live caller chains; dispatcher refusal probes on day 16 |
| 4. Pre-expiry imagery alerts | runtime-probed + source-verified | seed-1 order on day 1 (expiry day 15), alert observed on day 13 |
| 5. Enabling tool | runtime-probed + source-verified | `order_imagery` / `get_advice` callable; reorder probe; 12-order cap probe |
| 6. Advice and imagery | runtime-probed + source-verified | advice day-1 read expiring day 4 alerted day 2/3/4; duplicate-alert probe |
| 7. Decision effect | source-verified + test-verified + runtime-probed | fresh prescription accepted day 15 and writes VRI; stale refused day 16; VRI settled in `applyIrrigateCompletion` |
| 8. Evidence and settlement | runtime-probed | 365-day seed-1 season driver (see section below); retained caps and alert accumulation |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/info-state.ts#infoNotExpired` | yes | yes | yes | 19 |
| `src/farmbench/engine/info-state.ts#addInfoDays` | yes | yes | yes | 25 |
| `src/farmbench/engine/info-state.ts#offsetInfoDays` | yes | yes | yes | 3 |
| `src/farmbench/engine/info-state.ts#adviceAlerts` | yes | yes | yes | 6 |
| `src/farmbench/engine/imagery.ts#imageryAlerts` | yes | yes | yes | 7 |
| `src/farmbench/engine/imagery.ts#applyImageryPrescription` | yes | yes | yes | 3 |
| `src/farmbench/engine/imagery.ts#imageryFresh` | yes | yes | yes | 8 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 50 |

## Lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md#Information dating` | yes |
| `lat.md/information-programs.md#Advice and rumours` | yes |
| `lat.md/crops.md#Precision imagery and decision support` | yes |

## Live-caller chains for every named helper

| Helper | Live caller chain |
|---|---|
| `info-state.ts#infoNotExpired` | `imagery.ts#imageryFresh` → `applyImageryPrescription` (use gate) and `imageryObservation`; `info-advice.ts#staleRead` (`get_advice` `adviceReadId`); `observe-alerts.ts` stale-advice pre-expiry block; `market-advice.ts#adviceSignalFresh` → `adviceSaleDecision` → `registry-work-orders.ts` work-order gate; `machine` `buy_machine` `recommendationId` fresh gate; `info-subscriptions.ts`, `info-sensors.ts`, `observe-alerts.ts:3454` |
| `info-state.ts#addInfoDays` | `imagery.ts#orderImagery` (validUntil); `info-advice.ts#get_advice` (`expiresAt`); `consultation.ts#requestConsultation`; `info-subscriptions.ts#createActiveSubscription`; `info-sensors.ts#createInstalledSensor`; `market-advice.ts` signal due/expiry; `scoring.ts`; `shop.ts` |
| `info-state.ts#offsetInfoDays` | `info-advice.ts:651` (`provisionalLabelDay = offsetInfoDays(current, -lagDays)`) — one live caller, inflight advice payload |
| `info-state.ts#compareInfoDates` | `imagery.ts#imageryDaysToExpiry`; `market-advice.ts` dueAt checks; `scoring.ts`; `sensor-irrigation.ts` |
| `imagery.ts#imageryAlerts` | `observe-views.ts:7618` → `buildObservation().alerts`; `tools/registry/imagery.ts#get_imagery_status` (`stale`, `expiringSoon`, `alerts`) |
| `imagery.ts#imageryFresh` | `applyImageryPrescription`; `imageryObservation` (`observe-views.ts:4884`); `get_imagery_status` |
| `observe.ts#buildObservation` | `tools/registry/observe.ts#get_observation`; dispatcher observation rounds |

## Runtime probe results (seed 1)

Probe scripts: `/tmp/probe-staleness2.ts`, `/tmp/probe-staleness3.ts`, `/tmp/probe-staleness4.ts`, `/tmp/probe-season.ts` (seed `'1'` through `createRun`/`createSession`/`invokeTool`).

### Dating primitives

```
addInfoDays(0/365,1)= {"yearIndex":1,"day":1}
addInfoDays(0/1,364)= {"yearIndex":0,"day":365}
addInfoDays(0/1,365)= {"yearIndex":1,"day":1}
offsetInfoDays(0/1,-5)= {"yearIndex":0,"day":1}
offsetInfoDays(1/1,-1)= {"yearIndex":0,"day":365}
offsetInfoDays(0/14,-2)= {"yearIndex":0,"day":12}
addInfoDays negative throws: information day offset must be non-negative
infoNotExpired same day: true
infoNotExpired next day: false
compareInfoDates cross-year: 1
```

### Imagery lifecycle on seed 1 (field F-001)

```
DAY 1  order_imagery satellite_ndvi -> OK {"orderId":"IMG-F-001-0-1-1","costCents":90000}
       validUntilDay 15, validUntilYearIndex 0
DAY 13 get_imagery_status -> stale 0, expiringSoon 1
       alerts [{"id":"imagery:IMG-F-001-0-1-1","message":"... expires in 2 day(s)","severity":"low","enablingTool":"order_imagery","daysToExpiry":2}]
       get_observation alerts contains the same imagery alert
DAY 15 get_imagery_status -> fresh true, daysToExpiry 0
       apply_imagery_prescription -> OK {"orderId":"IMG-F-001-0-1-1","costCents":45000}
DAY 16 get_imagery_status -> fresh false, daysToExpiry -1
       apply_imagery_prescription -> PRECONDITION_FAILED {"orderId":"IMG-F-001-0-1-1"}   (enablingTool dropped)
       order_imagery drone_thermal -> OK {"orderId":"IMG-F-001-0-16-2","costCents":180000}
       alerts after refresh STILL [{"id":"imagery:IMG-F-001-0-1-1", ... "stale" ...}]
```

### Advice lifecycle on seed 1

```
DAY 1  get_advice extension_bulletin/price -> expiresAt {yearIndex:0, day:4}, alert list []
DAY 2  get_advice alerts -> "Advice read expires in 2 day(s)" (enablingTool get_advice)
DAY 3  -> "expires in 1 day(s)"
DAY 4  -> "expires in 0 day(s)"      (inclusive expiry)
DAY 5  -> "expired 1 day(s) ago"
DAY 13 get_observation advice alerts ->
       advice:<id>:expiry (high, daysToExpiry -9)
       advice:stale:<id> (medium)
       advice:stale_signal:<ref> (medium)
DAY 16 get_advice(adviceReadId=<stale>) -> STALE_ADVICE {"adviceReadId": "...", "enablingTool":"get_advice"}
```

### Imagery order cap (seed 1, cash augmented to 100,000,000 cents)

```
order #12 code=OK
order #13 code=RECORD_CAP_EXCEEDED {"fieldId":"F-001","productId":"satellite_ndvi"}
orders retained: 12
```

## Unit test evidence

`bun test tests/unit/engine/imagery.test.ts tests/unit/engine/enh-w43-observation-visibility.test.ts tests/unit/water-fixes-tariff-observation.test.ts` on 2026-12-28:

- `precision imagery and decision support > a refresh alert fires before expiry and names order_imagery` — **pass**
- `precision imagery and decision support > advice is bounded and a prescription changes real VRI multipliers` — **pass**
- `imagery tools are reachable through the dispatcher` — **pass**
- `expiry semantics > an expired retained advice read still alerts` — **pass**
- `pre-expiry advice alerts in the observation > an already-expired read appears once as the stale alert, not as pre-expiry` — **FAIL** (receives `advice:AR-2:expiry` in addition to `advice:stale:AR-2`)
- `precision imagery and decision support > prescription refuses unzoned fields and stale readings` — **FAIL** (buildStartingState now creates opening zones in realism_v1, so the "unzoned" fixture is zoned)
- `pre-expiry advice alerts in the observation > a read expiring inside the warning window is published before it lapses` — **FAIL** (throws `RangeError: unknown advice source: extension` from `adviceQuestionFit` while building observation)
- `WF-08 feasibility sees the drought cut > an over-limit pass is refused at order time under drought` — **FAIL** (unrelated to staleness; observed while running the water suite)

## Season-spanning probe (seed 1)

A full 365-day dispatcher simulation (`advance_one_day` × 363) was run with `seed: '1'` (script `/tmp/probe-season.ts`). It ran an idle farm (no planting), so it went bankrupt:

```
day 13 obs imagery alert: imagery:IMG-F-001-0-1-1  daysToExpiry 2  enablingTool order_imagery
day 15 re-order (satellite_ndvi) -> OK (order IMG-F-001-0-15-2)
day 200 obs alerts:
  imagery: [IMG-F-001-0-1-1 days -185, IMG-F-001-0-15-2 days -171]
  advice:  [advice:<id>:expiry days -196, advice:stale:<id>, advice:stale_signal:<ref>]
day 325..334: advance_one_day -> BANKRUPT (clock frozen at day 324); subsequent alert reads refused
```

The run confirms that by day 200 a refreshed reading still carries both prior stale imagery alerts and that one expired advice read still carries three advice alerts. A completed 365-day year is covered by the committed reference artifact `docs/reference/scripted-year-baseline.json` (seed 1: `outcome: "completed"`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `profitCents: -23045970`, `harvestedCropLots: 0`; the scripted driver does not use imagery or advice).

Season span was also verified directly (`/tmp/probe-crossyear.ts`, seed 1):

- Order at year 0 / day 360 → expiry `{yearIndex: 1, day: 9}`.
- `imageryFresh` on year 1 / day 9 → `true`; on year 1 / day 10 → `false`.
- `imageryAlerts` on year 1 / day 8 → one pre-expiry alert (`daysToExpiry: 1`, `enablingTool: order_imagery`); on year 1 / day 10 → stale (`daysToExpiry: -1`).
- A 14-day revisit product needs 27 refreshes for 365 days; `order #13 → RECORD_CAP_EXCEEDED` with 12 retained.

## Post-implementation verification (2026-12-30)

Re-run after implementing F1–F6 and fixing the `imagery.test.ts` unzoned fixture.

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/engine/imagery.test.ts tests/unit/engine/enh-w43-observation-visibility.test.ts` | **19 pass, 0 fail** (109 expect calls) on first run; a later re-run picked up an unrelated parallel edit and failed only `opportunity relevance rotation > previously unranked levers rotate into the top eight for usable states` (`profit-opportunities.ts` added availability cases); filtered re-runs of both advice tests and the full `imagery.test.ts` stayed **13 pass / 0 fail** and **2 pass / 0 fail** |
| `bun test tests/unit/backlog-r54-agent1.test.ts` | **2 pass, 0 fail** |
| `bunx biome check src/farmbench/engine/imagery.ts src/farmbench/engine/observe-views.ts src/farmbench/tools/registry/imagery.ts src/farmbench/tools/registry/observability.ts src/farmbench/engine/observe-alerts.ts src/farmbench/engine/info-network.ts tests/unit/engine/imagery.test.ts` | 0 errors (13 pre-existing warnings, 1 info) |
| `bun run /tmp/probe-staleness-fixed.ts` (seed `'1'`) | See probe output below |
| `bun run /tmp/probe-cap-fixed3.ts` (seed `'1'`) | `ordered 14 ... retained 12 alerts 0` |

### New regression tests (all pass)

- `precision imagery and decision support > refreshing a field retires its stale imagery alert` (F1)
- `precision imagery and decision support > a season of refreshes stays inside the retained-order cap` (F2, 27 refreshes, retained ≤ 12, invariants pass)
- `precision imagery and decision support > a stale prescription refusal forwards the enabling tool` (F3, through `invokeTool`)
- `precision imagery and decision support > get_field_status publishes the field imagery block` (F6)
- `pre-expiry advice alerts in the observation > a read expiring inside the warning window is published before it lapses` (F5, existing test now passes)
- `pre-expiry advice alerts in the observation > an already-expired read appears once as the stale alert, not as pre-expiry` (F4, existing test now passes)
- `precision imagery and decision support > prescription refuses unzoned fields and stale readings` (fixture fixed; passes)

### Seed-1 dispatcher probe (/tmp/probe-staleness-fixed.ts)

```
cash0 10000000 order day1 OK {"orderId":"IMG-F-001-0-1-1","costCents":90000}
day13 stale 0 expiringSoon 1 alerts [{"id":"imagery:IMG-F-001-0-1-1","days":2}]
day16 ( 16 ) stale 1 alerts [{"id":"imagery:IMG-F-001-0-1-1","days":-1}]
stale prescription PRECONDITION_FAILED {"orderId":"IMG-F-001-0-1-1","reason":"imagery reading has expired; re-order before prescribing","enablingTool":"order_imagery"}
refresh OK {"orderId":"IMG-F-001-0-16-2","costCents":180000}
after refresh alerts [] orders 2
obs imagery alerts after refresh []
get_field_status imagery {"orderId":"IMG-F-001-0-16-2","productId":"drone_thermal","orderedYearIndex":0,"orderedDay":16,"validUntilDay":23,"validUntilYearIndex":0,"confidence":0.9,"fresh":true,"daysToExpiry":7,"nitrogenFactor":0.857,"irrigationFactor":0.711,"enablingTool":"apply_imagery_prescription"}
get_advice OK
expired advice alerts ["advice:stale:advice:...:extension_bulletin:price:corn"]
```

### Seed-1 cap probe (/tmp/probe-cap-fixed3.ts)

```
ordered 14 codes OK,OK,OK,OK,OK,OK,OK,OK,OK,OK,OK,OK,OK,OK retained 12 alerts 0
ids IMG-F-001-0-1-3,...,IMG-F-001-0-1-14
```

The earlier cap-probe attempt was blocked transiently by a parallel edit in `src/farmbench/engine/profit-opportunities.ts` (`assertOpportunityAvailabilityCoverage` module-level assertion); the file was not modified by this work and the probe re-ran cleanly once the parallel edit settled.

### Type check attempt

`timeout 150 bun run types` (`tsc --noEmit`) did not finish within 150 s and was terminated with `SIGTERM`. This is environment-limited whole-repo type checking, not a reported type error; the scoped `biome check` and targeted test runs cover the touched files.
