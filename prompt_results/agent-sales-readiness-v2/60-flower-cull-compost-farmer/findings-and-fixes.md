# Findings and fixes - 60 flower-cull-compost farmer

## High

### F60-01 - The `flower_cull` channel can never settle its only accepted grade
- **Severity**: High (advertised outlet dead / contradictory authority).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/catalog/data/markets/markets.json:117-132` (accepts only `cull`),
  `src/farmbench/tools/registry/market-channels.ts:715-738` (grade accepted),
  `market-channels.ts:828-853` (consumption gate next),
  `src/farmbench/engine/food-safety.ts:480-489` (`cull` is an unsound grade),
  `food-safety.ts:547-582`, `:816-857`.
- **Why it matters**: a cull lot passes the cull channel's grade gate, then the shared
  human-consumption gate refuses it as `UNSOUND_LOT`. The salvage outlet is unreachable, so the
  catalog row is dead data and the agent's only cull exit is a forced-sale disposal at 25 cents per
  bunch (`src/farmbench/engine/flower-enterprise.ts:38`, `:470`).
- **Fix**: choose one authority. Either remove `flower_cull` from the channel catalog, or exempt a
  documented disposal outlet from the human-consumption gate while keeping the cull haircut and
  posting the disposal cost.
- **Positive regression**: put a cull flower lot in inventory, sell at `flower_cull` -> either a
  priced salvage settlement or an explicit `NOT_A_SALE_OUTLET` rejection, never a silent dead end.
- **Negative regression**: the same cull lot at `florist_direct` -> `UNACCEPTED_GRADE` and no cash.
- **Re-verified**: the cull channel still accepts only `cull` (`markets.json:118-126`); the grade
  gate still passes it (`market-channels.ts:613-628`, `:715-738`); `lotConsumptionBlock` still
  returns `UNSOUND_LOT` for `cull` (`food-safety.ts:480-489`, `:547-571`, `:828-853`). Confirmed.
- **Fix assessment**: Valid, but the negative regression is wrong. A cull lot at a non-cull channel
  is not rejected with `UNACCEPTED_GRADE`: `disposeRefusedLotForForcedSale` pays for its disposal
  and returns `OK` with `disposal: true` (`market-channels.ts:619`, `:650-676`, `:715-738`,
  `src/farmbench/engine/flower-enterprise.ts:184-196`). The correct negative regression is: the
  same cull lot at `florist_direct` settles no revenue and posts exactly one 25c/bunch disposal.

### F60-02 - The only committed 365-day evidence is a priced proxy
- **Severity**: High (materially misleading evidence).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/runner/lifecycle-drivers-environmental.ts:1560-1567` and
  `:1540-1543`.
- **Why it matters**: lens 60 is `proxyLens(marketLens(..., 'flower cull disposal avoidance (priced
  proxy)', 460, 300))`, marked `proxy: true`. It compares market prices, not cull routing, compost
  or waste duty, so the boundary's economic claim is not evidenced.
- **Fix**: add a non-proxy arm that grades a cull lot and disposes or composts it.
- **Positive regression**: the arm shows a bounded cash loss and no standing credit on seed 42.
- **Negative regression**: donating the cull lot is refused.
- **Re-verified**: the lens is still `proxyLens(marketLens('60-flower-cull-compost-farmer',
  'flower cull disposal avoidance (priced proxy)', 460, 300))` at
  `lifecycle-drivers-environmental.ts:1560-1567`; `proxyLens` still sets `proxy: true` (`:1540-1543`).
  Confirmed.

## Medium

### F60-03 - Flower cull cannot feed compost
- **Severity**: Medium (partial mechanic / persona unsupported).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/engine/manure-storage.ts:856-924`, especially `:873-875` and `:890-899`.
- **Why it matters**: `buildCompostPile` only accepts stored herd manure (`feedstockKg >
  herdManureKg` -> `INSUFFICIENT_INVENTORY`) and draws from the manure pool. There is no flower-cull
  feedstock record or pool, so the persona's compost route does not exist.
- **Fix**: add a flower-cull feedstock pool with its own mass ledger, or document disposal-only.
- **Positive regression**: cull bunches in, compost feedstock, finished mass = 55% of input.
- **Negative regression**: requesting more feedstock than stored returns `INSUFFICIENT_INVENTORY`.
- **Re-verified**: the feedstock gate still compares against `facility.levelKg` and
  `herdManureKg(state)` and draws through `removeManureFromPool`/`drawManureFromStorage`
  (`manure-storage.ts:873-899`); finished/lost mass still uses `COMPOST_FINISHED_SHARE = 0.55`
  (`:104`, `:912-913`). Confirmed.

### F60-04 - No flower-cull waste duty
- **Severity**: Medium (partial mechanic).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/engine/waste-system.ts:78-104` (`WasteDutyKind` and
  `WASTE_DUTY_KINDS`), `:109-122`, `:172-190`, `:425-431`.
- **Why it matters**: the waste system charges real cash and standing for its published duties, but
  none covers unmanaged organic/flower waste. Cull flowers left unmanaged are invisible unless an
  unrelated sampled duty is missed.
- **Fix**: add a flower-cull (or organic-waste) duty to the kind union and cost table.
- **Positive regression**: an unmanaged cull pile triggers the duty and debits cash / docks standing.
- **Negative regression**: a managed disposal posts once and no duty.
- **Re-verified**: `WasteDutyKind` still has 11 members, none flower/organic-cull specific
  (`waste-system.ts:78-104`), with costs at `:110-122`. Confirmed.

## Low

### F60-05 (Low; scope corrected) - No cull-count or compost-availability readout
- **Severity**: Low.
- **Evidence**: source-verified.
- **Where**: observation slices (`src/farmbench/engine/observe-views-slices.ts:163`) show flower lots
  and handling class, not cull counts or compost feedstock headroom.
- **Why it matters**: the agent cannot decide between salvage, compost and disposal from observation.
- **Correction**: cull counts are exposed. `flowerEnterpriseObservation` publishes
  `cullBunches`/`cullSharePct` per crop and in total (`src/farmbench/engine/flower-enterprise.ts:652-699`),
  it is included in observation as `flowerEnterprise` when flower stock exists
  (`src/farmbench/engine/observe.ts:3231-3238`), and the `get_flower_enterprise` tool returns it
  (`src/farmbench/tools/registry/diversification.ts:575-595`). What remains missing is compost
  feedstock availability / accepted feedstock sources. The finding is narrowed accordingly.
- **Fix**: add compost feedstock availability and accepted sources to the existing flower
  enterprise readout rather than a new cull-count field.

### F60-06 - The nearest waste owner is animal-only
- **Severity**: Low.
- **Evidence**: source-verified.
- **Where**: `src/farmbench/engine/waste-system.ts:85` (`dead_stock`).
- **Why it matters**: the only stock-disposal duty is animal carcass handling; an organic crop
  residue has no analogue. This is the nearest verified owner to extend for F60-04.
- **Re-verified**: `dead_stock` is still in the union (`waste-system.ts:85`, `:99`) with a 22,000c
  cost (`:117`). Confirmed.

## New findings (enhancement pass)

### NEW-01 - Flower cull counts use a different grade resolver than settlement
- **Severity**: Medium (hidden state / routing blind spot).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/engine/flower-enterprise.ts:598-605` (counts cull only when
  `lot.grade ?? storageQuality.flowerQuality.grade === 'cull'`), vs
  `src/farmbench/engine/flower-quality.ts:240-255` (`persistedFlowerSaleGrade` floors unknown or
  absent grades to `cull`) and `src/farmbench/engine/flower-enterprise.ts:313-319` (settlement uses
  the persisted resolver).
- **Why it matters**: a lot with no stamped grade and no snapshot grade is counted as non-cull in
  the budget readout (`cullBunches`/`cullSharePct`) but is treated as cull at sale and disposal. The
  agent reads a healthy bunch count for stock that can never sell at the florist, and the cull
  share understates the disposal load. It also misses snapshot-only cull lots whose stamp is absent.
- **Fix**: use `persistedFlowerSaleGrade(lot) === 'cull'` (plus the failed-holding check) in
  `flowerEnterpriseBudget`.
- **Positive regression**: a lot with no grade anywhere counts as cull and appears in
  `cullSharePct`.
- **Negative regression**: a stamped `florist_b` lot is not counted as cull.

### NEW-02 - Two different disposal cost authorities for flower lots
- **Severity**: Low (localized pricing drift).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/engine/food-safety.ts:590` (`LOT_DISPOSAL_COST_CENTS = 2_500`),
  `:635-651` (refusal quote), `:660-699` (flat charge) vs
  `src/farmbench/engine/flower-enterprise.ts:38` (`FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH = 25`),
  `:470-515` (per-bunch charge); quote surfaced at
  `src/farmbench/tools/registry/market-channels.ts:836-850`.
- **Why it matters**: a cull flower lot at a non-cull channel is disposed through the per-bunch
  flower authority (25c each), but a flower lot refused for a hold/quarantine/residue falls through
  `disposeRefusedLot` and is charged a flat 2,500c. The tool's refusal quote always reports the flat
  2,500c, so the agent cannot predict the real charge: it overpays on small lots and underpays on
  large ones.
- **Fix**: make `refusedLotDisposal` flower-aware (disposed bunches x 25c) and route every flower
  disposal through `disposeFlowerLot`.
- **Positive regression**: a 10-bunch refused flower lot costs 250c at every outlet and the refusal
  quote says 250c.
- **Negative regression**: a non-flower refused grain lot still costs the flat 2,500c.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F60-01 | Confirmed (negative regression corrected) |
| F60-02 | Confirmed |
| F60-03 | Confirmed |
| F60-04 | Confirmed |
| F60-05 | Corrected (scope: cull counts are exposed; only compost availability is missing) |
| F60-06 | Confirmed |
| NEW-01 | New |
| NEW-02 | New |

Counts: 5 confirmed / 1 corrected / 0 invalidated / 2 new.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-LIEN-OUTLETS` - Lien guard applied to forced-sale disposal and every consumed lot. Source: `tools/registry/market-channels.ts; tools/registry/storage.ts`. Test: `tests/unit/engine/enh-lien-outlets.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
