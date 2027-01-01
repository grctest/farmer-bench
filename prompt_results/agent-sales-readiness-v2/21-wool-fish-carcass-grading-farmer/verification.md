# Verification

Runtime + source audit on 2026-12-29 against the current `src/` and `lat.md/` tree, with fixed seed `--seed 1`.

## Source symbol anchors and live callers

| Anchor | File | Caller count (src) | Live caller chain |
|---|---|---|---|
| `WOOL_CENTS_PER_LB` | `src/farmbench/engine/animal-enterprises.ts:39` | 4 | `shearWool` → `applyWoolClip` (lot book value); `manage_livestock shear`; `observe-alerts.ts:5295` readout. Settlement quote uses catalog `wool` price instead. |
| `fishGrade` | `src/farmbench/engine/animal-enterprises.ts:443` | 3 | `harvestFishPond:1427` (lot grade), `observe.ts:6309` (pond grade), `observe-alerts.ts:2251` (grade alert). |
| `GRADE_MULTIPLIERS` | `src/farmbench/engine/market-sale-paths.ts:915` | 1 consumer | Read only by `gradeMultiplier:932`, which prices every lot via `settledLotPriceCents` and every cull/processing lot. |
| `gradeMultiplier` | `src/farmbench/engine/market-sale-paths.ts:930` | 20+ | `sellLivestockProduct`, `sellFish`, `send_to_processing`, `process_livestock`, `cull_livestock`, wool clip, apiary, value-added. |
| `processorDeliveryAcceptance` | `src/farmbench/engine/livestock-processing.ts:1006` | 2 | `send_to_processing` (`markets.ts:2233`) and `manage_livestock action=auction` (`registry-livestock-depth.ts:677`). |
| `MEAT_DRESSING_SHARE` / `dressingShareFor` | `src/farmbench/engine/livestock-processing.ts:50,79` | 2 tool callers + helper | `process_livestock` (`animal-care.ts:1440`), `send_to_processing` (`markets.ts:2185`). |
| `buildObservation` | `src/farmbench/engine/observe.ts` | live tool | `get_observation` → observation payload. |
| `fishLotConsumptionBlock` | `src/farmbench/engine/animal-enterprises.ts:1634` | 2 | `sellFish:1686`, `fishOutletRefusalAlerts` (`observe-alerts.ts:2948`). |

## lat.md references checked

- `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/enterprise-economics.md`, `lat.md/catalog-domains.md`, `lat.md/marketing-channels.md`, `README.md` — all present and cited.
- Doc discrepancy recorded (F-12): `lat.md/livestock-systems.md:135` says grade-C fish lots are blocked; the code sells them at 0.85×.

## Fixed-seed dispatcher probes (seed `1`)

All probes used `createRun({ seed: '1' })` + `createSession` + `invokeTool` from `src/farmbench/runner/dispatcher.ts`; none modified the repo. Full logs are in `/tmp/p21/`.

### `probe-wool.ts`

```
SHEAR {"code":"OK","data":{"quantityLb":400}} lot grade B valueCents 40680
OBS_SHEEP_WOOL_BEFORE {"wool":null}
SELL_ARRIVAL_DAY {"code":"STANDSTILL_BLOCK", ... daysRemaining:6}
SELL_FORGED_PRICE {"code":"INVALID_SALE","data":{"field":"price",...}}
SELL_WOOL {"code":"OK", priceCentsPerUnit:102, revenueCents:106, bookValueCents:102, productQualityMultiplier:0.9026, welfareScore:82, welfareMultiplier:1.039}
SELL_WOOL_GRADE_A revenueCents 11741 / B 10598 / C 8416
```

### `probe-fish.ts`

```
BUILD_POND on leased land -> FIELD_NOT_OWNED (buy_land)
BUILD_POND with owned parcel -> INSUFFICIENT_CASH (borrow_operating_line)
BUILD_POND with capital -> OK pondId POND-0-1 acres 40
STOCK on day 1 -> OUT_OF_SEASON (get_lifecycle_chain); day 60 -> OK 500 fingerlings
GROWN_POND healthPct 100 fingerlings 247 growthDays 120 grade A
HARVEST {"code":"OK","data":{"quantityLb":371}}
FISH_LOT {"grade":"A","quantity":371,"valueCents":204050}
SELL_FISH {"code":"OK","data":{"revenueCents":204050}}
SELL_PRODUCT_FISH {"code":"NOT_FOUND","data":{"productId":"fish","rawCode":"UNKNOWN_ID"}}
SELL_FISH_GRADE_A 55000 / B 50000 / C 42500
```

### `probe-carcass.ts` / `probe-carcass2.ts`

```
PROCESS_SWINE 5 head -> pork 816 lb grade C valueCents 44064
SELL_PORK priceCentsPerUnit 54 revenueCents 45959 netRevenueCents 45844
SEND_SWINE_PROCESSING -> VALIDATION_ERROR "carcass weight is unknown" (run_weigh_session hint)
SEND_SHEEP_PROCESSING -> OK payoutBasis "lamb cull value per head (B)" basePayoutCents 90000
WEIGH schedule + weigh -> avgWeightKg 101
SEND_SWINE_STANDARD -> OK payoutBasis "pork at 74% dressing per head (B)" payoutCents 56287 standing 50->52
PROCESS_SWINE_REMAINING -> pork 824 lb valueCents 55620
SEND_SWINE_POOR -> DELIVERY_REJECTED "transport welfare below floor"
SEND_SWINE_REJECT (low health) -> grade C welfare 66 payoutCents 42917
ACCEPTANCE_OK/UNDERWEIGHT/LOW_WELFARE/WITHDRAWAL/SICK -> accepted booleans and reasons as cited in 06
```

### `probe-dressing.ts`

```
SHEEP 60 kg  -> lamb 331 lb grade A valueCents 59580
SHEEP 100 kg -> lamb 551 lb grade A valueCents 99180
SWINE 100 kg -> pork 816 lb grade B valueCents 55080
```

### `probe-obs3.ts`

```
OBS_WOOL_ONLY {"saleable":[{"cropId":"wool","grade":"B","basePriceCentsPerUnit":0,"netQuoteCentsPerUnit":1,"enablingTool":"sell_spot"}]}
OBS_POND {"hasPondsKey":true,"ponds":[{"id":"POND-TEST",...,"healthPct":60,"grade":"C","gradeBasis":"persisted-state","gradeSettlementInput":true}],
          "alerts":[{"id":"pond:POND-TEST:grade:C",...,"grade C sells at 0.85x ..."}]}
FISH_STATUS_GRADE {"grade":null,"healthPct":60}
```

## Timing (blocker for a 365-day season)

- `createRun({ seed: '1' })` boot: ~665 ms.
- 4 `endPhase` ticks (one day): **31,722 ms**; with `spatial.gridEnabled:false`: **28,657 ms**.
- Extrapolated 1,460-tick year: **≈3.2 hours**. Full 365-day dispatcher season not completed.

## Method

- Evidence classes: `source-verified` (file/symbol + live-caller trace) and `runtime-probed` (fixed seed `1` dispatcher probes above).
- No `src/`, test, catalog, config or `lat.md/` files were modified; only the report files in `prompt_results/agent-sales-readiness-v2/21-wool-fish-carcass-grading-farmer/` were replaced.

## Post-fix verification (2026-12-30)

### Targeted tests (all passed)

| Command | Result |
|---|---|
| `timeout 300 bun test tests/unit/engine/agent-sales-readiness-v2-wool-fish-carcass.test.ts` | 14 pass, 0 fail |
| `timeout 300 bun test tests/unit/entity-readiness/animals-swine.test.ts tests/unit/engine/enh-herd-detail-view.test.ts tests/unit/r59-agent3-wool-value.test.ts` | 40 pass, 0 fail |
| `timeout 300 bun test tests/unit/entity-readiness/animals-fish-pond.test.ts tests/unit/v6-aquaculture-implementation.test.ts` | 47 pass, 0 fail |
| `timeout 300 bun test tests/unit/w2-processing.test.ts tests/unit/engine/livestock-depth-e.test.ts tests/unit/wire-canonical-helpers.test.ts` | 40 pass, 0 fail |
| `timeout 300 bun test tests/unit/observation-completeness-sales.test.ts tests/unit/engine/sales-grade-haircut-readiness.test.ts` | 15 pass, 0 fail |
| `timeout 300 bun test tests/unit/engine/mycotoxin-phi-downgrade-readiness.test.ts tests/unit/engine/enh-sheep-shear.test.ts` | 13 pass, 0 fail |
| `timeout 300 bun test tests/unit/catalog/loader.test.ts` | 9 pass, 0 fail |
| `timeout 120 bun test tests/unit/engine/animal-enterprises-fish-grade.test.ts` | 4 pass, 0 fail |
| `timeout 180 bunx tsc --noEmit -p tsconfig.scoped.json` | exit 0, no diagnostics |
| `timeout 120 bunx biome check <touched files>` | no errors (13 pre-existing warnings/info) |

### Fixed-seed probes rerun against the fixed code

| Probe | Key post-fix observations |
|---|---|
| `/tmp/probe21-wool.ts` (`--seed 1`) | `SALEABLE` wool row: `base=113`, `net=102`, `enablingTool=sell_product`; herd wool readout: `grade=B`, `priceCentsPerLb=102`, `clipValueCents=40680`, `clipLotId=WOOL-0-H-002`, `clipBasis=clip-lot` |
| `/tmp/probe21-fish.ts` (`--seed 1`) | fish status pond has `grade=A` (and `gradeBasis=persisted-state`), `economics.gradeHealthThresholds=[{A,85},{B,70}]`, `readiness` block present; observation `OBS_FISH base=500 net=550 tool=sell_fish`; `sell_fish` with price args → `VALIDATION_ERROR`; `sell_product fish` → `VALIDATION_ERROR` with `redirect:["sell_fish"]` |
| `/tmp/probe21-sheep2.ts` (`--seed 1`) | 5 × 60 kg sheep `send_to_processing` → `OK`, `payoutBasis="lamb at 50% dressing per head (A)"`, `basePayoutCents=59580`; unweighed swine → `VALIDATION_ERROR` with `enablingTool="manage_herd_work action=schedule kind=weigh"` |
| `/tmp/probe21-direct.ts` (`--seed 1`) | direct tool invocations confirm sheep carcass basis, fish status `grade=C` at health 60, thresholds, and the readiness block |
| `/tmp/probe21-timing.ts` (`--seed 1`, grid disabled) | boot 919 ms; 4 ticks = 19,601 ms; projected 1,460 ticks ≈ 7,154,191 ms (≈2 h) — F-04 remains compute-blocked |

### Behavior-change notes

- Animal-product `saleableLots` quotes now use the same authority as the sale handler (catalog livestock base × grade multiplier; fish provisional price × fish multiplier), with correct enabling tools.
- Sheep `send_to_processing` now prices on the shared lamb 50%-dressing carcass basis, matching `process_livestock`.
- Fish status now publishes the persisted-health grade and the four fish-loop prerequisites.
- Processor weight handling is explicitly accept/reject-only; the unreachable penalty was removed.
- Wool herd readout reports the unsold clip lot until it is sold; if no lot remains it keeps the next-clip projection and labels `clipBasis: "next-clip"`.

### Not run / environment-limited

- No full 365-day (1,460-tick) fixed-seed season: measured one day at 19.6 s (grid off), projecting ≈2 h; long sweeps are excluded by the bounded-run instruction. See F-04 above for the exact command and evidence.
