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

## Low

### F60-05 - No cull-count or compost-availability readout
- **Severity**: Low.
- **Evidence**: source-verified.
- **Where**: observation slices (`src/farmbench/engine/observe-views-slices.ts:163`) show flower lots
  and handling class, not cull counts or compost feedstock headroom.
- **Why it matters**: the agent cannot decide between salvage, compost and disposal from observation.

### F60-06 - The nearest waste owner is animal-only
- **Severity**: Low.
- **Evidence**: source-verified.
- **Where**: `src/farmbench/engine/waste-system.ts:85` (`dead_stock`).
- **Why it matters**: the only stock-disposal duty is animal carcass handling; an organic crop
  residue has no analogue. This is the nearest verified owner to extend for F60-04.
