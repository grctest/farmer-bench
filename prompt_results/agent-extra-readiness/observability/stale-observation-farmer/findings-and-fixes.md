# Findings and fixes - stale observation farmer

**Verdict: NOT READY** for the lens "the agent can distinguish fresh from stale
readings before acting".

**Counts:** Critical 0 · High 3 · Medium 6 · Low 7 (16 findings).

**Severity scale used here:** *Critical* blocks the lens on every path;
*High* blocks the main path or permanently bricks a mechanic; *Medium*
materially degrades correctness/observability with a workaround; *Low*
cosmetic, consistency or disclosure gap.

**Evidence labels:** source-verified (file/symbol read in this checkout);
schema-probe (pure `exportToolSchemas()` evaluation, no farm state);
committed-artifact (test/JSON read as text, not executed). No test or season was
run.

---

## High

### F1 - `order_imagery` provider schema omits `product_id`; no product catalog is published

- **Evidence:** `src/farmbench/engine/imagery.ts#IMAGERY_PRODUCTS`
  (imagery.ts:24-46) is the closed product vocabulary and
  `#orderImagery` (imagery.ts:151-152) requires a member.
  `src/farmbench/tools/registry/imagery.ts#imageryToolEntries` reads
  `productId`/`product_id` (registry/imagery.ts:35-38). The schema probe of
  `exportToolSchemas()` shows `order_imagery` properties
  `action, advisoryOnly, field_id, order_id, payForSandbags, verb, work_order_id, dry_run`
  - no product key. `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`
  (input-schema-fallbacks.ts:1401-1420) does return `productId`/`product_id`
  (from `tools.order_imagery` in `input-schema-fallbacks.json`), but
  `src/farmbench/tools/registry.ts#mutationToolArgKeys` (registry.ts:392-413)
  drops them because "product" is not in the description
  (registry/imagery.ts:30-31). `#REQUIRED_TOOL_ARGS` (registry.ts:491-608) has
  no entry to force it back. `IMAGERY_PRODUCTS` has no consumer outside
  `imagery.ts` (grep of `src/`). `tests/unit/tools/reference-drift.test.ts:84`
  expects the provider schema to expose `fieldId` and `productId`.
- **Caller chain:** `order_imagery` (registry) -> `orderImagery` (engine) ->
  `IMAGERY_PRODUCTS[productId]`; no publisher of the catalog.
- **Impact:** a native schema-constrained agent cannot name a product. Every
  schema-legal call reaches `UNKNOWN_PRODUCT` (registry/imagery.ts:36-38), so no
  reading is ever bought and the rest of the lens is unreachable.
- **Fix:** add
  `order_imagery: [['fieldId','field_id'], ['productId','product_id']]` to
  `REQUIRED_TOOL_ARGS` (or give the tool a hand-written schema with
  `product_id` as an enum of `IMAGERY_PRODUCTS` ids), and publish the product
  rows from `get_imagery_status`.

### F2 - `apply_imagery_prescription` provider schema omits `order_id`

- **Evidence:** the handler reads `stringArgAny(asRecord(args), 'orderId', 'order_id')`
  (registry/imagery.ts:64); `#applyImageryPrescription` looks the order up by id
  and returns `UNKNOWN_ID` on a miss (imagery.ts:269-272). The schema probe
  properties list contains neither spelling (it is flooded instead with
  unrelated keys such as `priceCentsPerBu`, `capacityBuPerHour`,
  `feeCentsPerUnit`, `wage_cents_per_hour`, `reserveCentsPerHead` and
  `yardageCentsPerHead`, admitted because the word `per` appears in "per-zone").
  `fallbackArgKeysFor` includes `orderId`/`order_id` for
  `tools.apply_imagery_prescription`, and the description has no "order" word
  for `mutationToolArgKeys` to match (registry/imagery.ts:61-62).
- **Caller chain:** `apply_imagery_prescription` (registry) ->
  `applyImageryPrescription` (engine) -> order lookup.
- **Impact:** the prescription cannot be applied by id from a native call; the
  action stage is unreachable even when a fresh reading exists.
- **Fix:** add `apply_imagery_prescription: [['orderId','order_id']]` to
  `REQUIRED_TOOL_ARGS` and stop advertising unread keys (hand-written schema).

### F3 - `MAX_IMAGERY_ORDERS` is a lifetime cap with no pruning or removal; after 12 orders imagery is permanently dead

- **Evidence:** `MAX_IMAGERY_ORDERS = 12` (imagery.ts:52) is enforced against
  the whole retained list (imagery.ts:153-156) and validated by
  `src/farmbench/engine/state/invariants-extra.ts#assertImageryState`
  (invariants-extra.ts:2025-2030). The only writer appends
  (imagery.ts:236-240); a grep of `src/` finds no prune/remove path. The status
  tool publishes no limit or remaining count (registry/imagery.ts:88-105), and
  the refusal carries no enabling tool (registry/imagery.ts:48-50). Compare
  `buy_sensor`, which counts only *active* hardware against `MAX_SENSORS`
  (info-economy.ts:359-366) and prunes expired subscriptions
  (`info-subscriptions.ts:142-147`).
- **Caller chain:** `order_imagery` -> `orderImagery` -> cap check; no Night
  pass or tool can reduce `extendedSystems.imagery.orders`.
- **Impact:** a normal 365-day year (revisits of 7-14 days) hits 12 purchases
  quickly; after that the agent can never buy imagery again, including the
  eco-credit evidence path, and the refusal names no remedy.
- **Fix:** prune expired orders on the Night pass (keep the newest per field, or
  a bounded window), or add a dismiss/remove action; publish
  `maxOrders`/`remaining` from `get_imagery_status`; add an enabling-tool hint.

---

## Medium

### F4 - The tool wrapper discards the engine's `enablingTool`/`reason` on refusals

- **Evidence:** `applyImageryPrescription` builds rich refusals
  (`reason` + `enablingTool: order_imagery`, imagery.ts:274-283;
  `enablingTool: soil_test` + `args`, imagery.ts:292-303), but
  `src/farmbench/tools/registry/imagery.ts#imageryToolEntries` returns
  `data: { orderId }` on every failure (registry/imagery.ts:66-68). The
  enabling-tools baseline records the resulting debt:
  `scripts/enabling-tools-baseline.json:155`
  (`src/farmbench/tools/registry/imagery.ts#<dynamic>: 2`).
- **Caller chain:** dispatcher -> `apply_imagery_prescription` -> wrapper
  branch on `result.ok` -> `{ orderId }`.
- **Impact:** the public path never tells the agent to refresh the reading or to
  run a precision-grid soil test, even though the engine computed both.
- **Fix:** forward the engine data (`data: { orderId, ...result.data }` and the
  same for `order_imagery`) and register the refusals in the coverage gate.

### F5 - Expired imagery alerts are permanent and unbounded per run

- **Evidence:** `imageryAlerts` (imagery.ts:364-381) maps every retained order
  each round; orders are never pruned (F3); alert ids are per order
  (`imagery:${order.id}`) with no dismiss field. They enter the observation
  fan-in at `observe-views.ts:5055`, and the text prompt keeps at most 25
  alerts ranked by severity (`src/farmbench/providers/prompt.ts`, prompt.ts:222,
  271-289, 712-745). Expired alerts are `medium`, expiring `low`
  (imagery.ts:376-377), with no `deadlineDay`.
- **Caller chain:** Night/round observation -> `observe-views.ts` alert fan-in ->
  prompt ranking.
- **Impact:** up to 12 stale alerts persist forever, crowd other alerts, and can
  themselves be dropped from the prompt with no way to acknowledge or clear
  them.
- **Fix:** alert only on the newest order per field, suppress after a bounded
  age, or prune expired orders; consider a dismissal stamp.

### F6 - Applying a prescription has no applied marker and no once-key; it can charge 45,000 cents repeatedly

- **Evidence:** `applyImageryPrescription` (imagery.ts:264-346) posts
  `PRESCRIPTION_COST_CENTS = 45_000` to `labor`/`cash` on every call
  (imagery.ts:55, 317-333) and writes nothing back to the order.
  `setVariableIrrigation` replaces the field rates idempotently
  (variable-irrigation.ts:137-166). The ledger memo
  `Imagery prescription: <fieldId>` is not an idempotency key.
- **Caller chain:** `apply_imagery_prescription` -> `applyImageryPrescription` ->
  `setVariableIrrigation` + `postLedgerEntry`.
- **Impact:** an agent retrying (or re-applying after a context reset) burns
  cash with zero state change and cannot tell the order was already used.
- **Fix:** stamp `appliedYearIndex/appliedDay` on the order (or post behind a
  `imagery-prescription:<orderId>` once key) and refuse a second application.

### F7 - `imageryAdvice.nitrogenFactor` is published but no tool consumes it

- **Evidence:** `imageryAdvice` returns `nitrogenFactor` and `irrigationFactor`
  (imagery.ts:245-261). `applyImageryPrescription` uses only
  `advice.irrigationFactor` (imagery.ts:307-315). A grep of `src/` for
  `nitrogenFactor` matches only its declaration and definition in `imagery.ts`;
  `get_imagery_status` merely displays the object (registry/imagery.ts:94).
- **Caller chain:** `orderImagery` values -> `imageryAdvice` -> status display;
  no settlement consumer.
- **Impact:** half the product's advertised decision support cannot change a
  decision.
- **Fix:** route the nitrogen factor into a real nitrogen prescription (e.g. the
  `variable_rate_apply` per-zone fertilizer path) or label it advisory-only and
  name the tool that can use it.

### F8 - Applied VRI factors and per-zone settlement are not observable; `settledIrrigationMmForZone` has no caller

- **Evidence:** `field.variableIrrigation` is written by
  `setVariableIrrigation` (variable-irrigation.ts:137-166) and settled in
  `water-rights.ts:1888-1910`, but no observation view projects it (grep of
  `observe*.ts`). `vriSettlement` is written at settlement
  (variable-irrigation.ts:130-133) and read only by
  `src/farmbench/engine/crop-zones.ts#settledIrrigationMmForZone`
  (crop-zones.ts:1581-1598), which has no caller in `src/` (grep).
- **Caller chain:** `apply_imagery_prescription` -> `setVariableIrrigation`
  (write) -> irrigation completion -> `settleVariableIrrigation` (write) ->
  orphan reader.
- **Impact:** after paying 45,000 cents the agent cannot confirm the factors or
  their per-zone effect; the only feedback is an aggregate soil-water change.
- **Fix:** project `variableIrrigation` and the last `vriSettlement` into
  `get_field_status`, and give `settledIrrigationMmForZone` a live caller.

### F9 - `get_imagery_status` and `apply_imagery_prescription` are not in the text-prompt priority set

- **Evidence:** the three imagery tools are registry indices 510, 511, 512 of
  524 (schema probe). The text prompt lists at most 200 names
  (`src/farmbench/providers/prompt.ts#visibleToolNames`, prompt.ts:222,
  321-370, 644-648), with priority = `EXPANSION_TOOL_NAMES` +
  `INFORMATION_DOMAIN_TOOL_NAMES` + profit-opportunity tools
  (prompt.ts:353-362). `src/farmbench/tools/registry.ts#INFORMATION_DOMAIN_TOOL_NAMES`
  (registry.ts:221-229) does not include the imagery group (it is in
  `field_work`). Only `order_imagery` is rescued, through the `precision`
  opportunity (`src/farmbench/engine/profit-opportunities.ts:111-116`,
  1036-1060); status and apply are in no priority set.
- **Caller chain:** provider prompt -> `visibleToolNames` -> 200-name slice.
- **Impact:** text-only providers cannot discover the freshness read or the
  apply action; only the purchase tool is visible.
- **Fix:** add the imagery tool names to `INFORMATION_DOMAIN_TOOL_NAMES` or
  `EXPANSION_TOOL_NAMES`.

---

## Low

### F10 - Day counts convert to expiry with two conventions under one inclusive predicate

- **Evidence:** subscriptions use `durationDays - 1` (info-subscriptions.ts:108-112),
  while imagery uses `+ revisitDays` (imagery.ts:195-198) and sensors
  `+ lifetimeDays` (info-sensors.ts:158); all are read by inclusive
  `infoNotExpired` (info-state.ts:337-345).
- **Impact:** a 7-day imagery band stays valid 8 calendar days and a 365-day
  subscription exactly 365; one silent off-by-one between artifacts.
- **Fix:** use one convention (prefer `- 1`) or document per artifact.

### F11 - Expiry-day wording says "expires in 0 day(s)" while the reading is still usable

- **Evidence:** filter/message at imagery.ts:368-375; `imageryFresh` is inclusive
  (imagery.ts:95-101; info-state.ts:341-344).
- **Fix:** `expires today (still usable)`.

### F12 - Imagery prices and the order cap are not disclosed before the charge/refusal

- **Evidence:** descriptions at registry/imagery.ts:30-31 and 61-62 say nothing
  about `IMAGERY_PRODUCTS` costs (imagery.ts:24-46) or
  `PRESCRIPTION_COST_CENTS` (imagery.ts:55); status (registry/imagery.ts:88-105)
  has no product list, cap or remaining count.
- **Fix:** publish prices and the cap in descriptions/status.

### F13 - `get_sensors` description promises a per-focus noise multiplier the handler does not return

- **Evidence:** description info-economy.ts:430-435; returned keys
  info-economy.ts:437-466 (`sensors`, `expired`, `catalogue`, `catalogAuthority`,
  `residualBySensorId`).
- **Fix:** add `noiseMultiplierByFocus` (using `sensorKindsForFocus`) or drop the promise.

### F14 - The observation's info noise label is subscription-only, not combined with sensors

- **Evidence:** `noiseMultiplier: subscriptionNoiseMultiplier(...)` in
  `buildObservation` (observe.ts:4114-4139); sensors contribute separately
  (e.g. imagery.ts:171-176, info-advice.ts:547-549).
- **Fix:** multiply the sensor contribution in, or rename the field to make the
  scope explicit.

### F15 - `cloudRisk` is a constant noise inflation, never a cloudy reading

- **Evidence:** `noiseScale = baseNoise * (1 + cloudRisk) * sensorMultiplier`
  (imagery.ts:175-176); no weather/cloud draw exists, and drone products have
  `cloudRisk: 0` (imagery.ts:32-45). `lat.md/crops.md:185` says confidence lets
  an agent discount "a cloudy reading".
- **Impact:** the published cloud mechanic cannot change a decision; clear and
  cloudy days read identically.
- **Fix:** derive cloud cover from the seeded weather and attenuate or reject the
  reading, or document it as a fixed product-level noise term.

### F16 - No shipped 365-day driver exercises imagery

- **Evidence:** grep of `src/farmbench/runner/` and `scripts/` finds no
  `order_imagery`/`apply_imagery_prescription`/`get_imagery_status` call outside
  tests; `runScriptedFarmYears` (`src/farmbench/runner/scripted.ts`) never buys
  imagery, so `docs/reference/scripted-year-baseline.json` contains no imagery
  decision.
- **Impact:** no end-to-end season artifact proves the freshness loop; only unit
  tests do.
- **Fix:** add a bounded scripted-year step that buys, ages, applies and settles
  one reading, and record it in the reference artifact.

---

## Verified working (not findings)

- `infoNotExpired` is inclusive (`current <= expiry`) and reused by imagery,
  sensors, subscriptions, advice, consultation, market advice and machinery
  (info-state.ts:337-345; live callers listed in Stage 2). The boundary is pinned
  by `tests/unit/entity-readiness/contractors-lawyer.test.ts:397-418`.
- `offsetInfoDays` has a live caller (`info-advice.ts:613`, published at `:754`).
- Imagery alerts fire **before** expiry (`days <= 2`), not only after
  (imagery.ts:364-381; `tests/unit/engine/imagery.test.ts:146-169`).
- `validUntilDay` **is** persisted together with `validUntilYearIndex`, derived
  from order day + product revisit (imagery.ts:195-209), and the invariant
  checks cross-year ordering (invariants-extra.ts:2025-2070;
  `tests/unit/engine/enh-slice-20.test.ts:114-125`).
- Sensor noise has a live installed-sensor caller and changes confidence:
  `buy_sensor` -> `createInstalledSensor` -> `infoNetwork.sensors` ->
  `orderImagery` -> `weatherSensorMultiplier` -> `sensorNoiseMultiplier`
  (info-economy.ts:275-420; info-sensors.ts:147-257; imagery.ts:171-194).
- Applying a prescription settles into real irrigation (`setVariableIrrigation`
  -> `settleVariableIrrigation` -> `effectiveMm`, variable-irrigation.ts:101-166;
  water-rights.ts:1888-1910) and a fresh reading reduces ecosystem-credit
  uncertainty (ecosystem-markets.ts:381-393, 595-606).
