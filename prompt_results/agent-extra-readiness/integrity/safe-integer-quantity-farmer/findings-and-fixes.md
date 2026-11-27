# Findings and fixes — safe-integer quantity farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe outputs are summarized in [README.md](README.md); probe scripts were run from `/tmp/opencode/probe-integrity-04/` and `/workspace/.tmp-siq/` and no repository code was modified.

---

## F1 — Critical: fractional spot-sale quantity writes a fractional lot and crashes the next tick

**File/symbol:** `src/farmbench/engine/markets.ts#assertSaleAmounts:505-512` checks only `Number.isFinite(quantity) && quantity > 0` (line 506) and `Number.isSafeInteger(priceCentsPerUnit)` (line 509). `#sellSpotLot:376-444` calls it (line 396), then writes `quantity: item.quantity - quantity` (line 440) with no integer guard.

**Live-caller chain:** `src/farmbench/tools/registry/markets.ts#sell_spot` (tool; `quantity` parsed at lines 195–199) → `src/farmbench/engine/markets.ts#sellSpot:337-373` → `#sellSpotLot:376-444` → `#assertSaleAmounts:505-512` → inventory mutation (line 440) → `src/farmbench/engine/state/invariants.ts#assertNonNegative:853-979` on the following `runTick` (`src/farmbench/engine/tick.ts#runTick:92` via `src/farmbench/engine/facade.ts#endPhase:281`). `sellSpotLot` has eight more live callers (`registry/logistics.ts:858`, `registry/market-channels.ts:549`, `registry/advanced-systems.ts:529`, `registry/markets.ts:126,529,1005`, `marketing-contracts.ts:788`, `perennial-blocks.ts:485`), so the gap is shared.

**`--seed 1` probe:** `frac-sell.ts` injected a valid 1000 kg corn lot, advanced to evening, and called `sell_spot qty=1.5`. Result: sale `code: "OK"`, `grossQuantity: 1.5`, `paidQuantity: 1.5`, `netRevenueCents: 662`, cash `10,000,000 → 10,006,662`; lot `1000 → 998.5` (`lotQuantityIsSafeInteger: false`). Immediately `hubAfterSale = "TypeError: state contains a negative or unsafe quantity: inventory.L-CORN-FRAC.quantity=998.5"`, and the next `end_phase` **threw the same TypeError** with stack `assertNonNegative (invariants.ts:975) → assertStateInvariants (95) → runScheduler (index.ts:682) → runTick (tick.ts:92) → endPhase (facade.ts:281)`. Integer control `qty=10` settled cleanly (lot `1000→990`, `hubAfterSale: "ok"`).

**Impact:** A text-only agent selling a converted fractional quantity gets an `OK` sale then an uncaught crash on the next phase advance, ending the season. The hub catches the bad state only *after* cash and inventory were mutated and returned to the session.

**Fix:** (1) add `if (!Number.isSafeInteger(quantity) || quantity <= 0) throw new RangeError('sale quantity must be a positive safe integer');` to `assertSaleAmounts` (markets.ts:505-512), ideally via `assertSafeInteger(quantity, 'sale quantity')` from `core/money.ts`; (2) mirror the same check at the tool boundary in `registry/markets.ts#sell_spot` before calling the engine so the error is a typed `VALIDATION_ERROR`; (3) add a regression test that `sell_spot qty=1.5` posts no cash and leaves the lot unchanged, covering the eight sibling `sellSpotLot` callers with a shared assertion.

---

## F2 — High: documented unit-conversion and rounding helpers have no production caller and return raw floats

**File/symbol:** `src/farmbench/core/units.ts#convertByFactor:208-213` returns `assertFiniteNumber(value * factor)` — a float, never rounded. `#hundredweightsToKilograms:102-104`, `#shortTonsToKilograms:112-114`, `#tonnesToKilograms:122-124`, `#bushelsToKilograms:132-137`, `#kilogramsToBushels:140-148` all delegate to it. `#toScaledInteger:180-191` is the only helper that rounds to a safe integer.

**Live-caller chain / absence:** whole-tree caller scan found these symbols only in `core/units.ts` (definitions), `public/core.ts` (re-exports), and `tests/unit/core/units.test.ts` / `tests/property/core/units.test.ts` — **no `src/` production caller and no tool**. Production conversion instead uses inline literals: `src/farmbench/tools/registry/storage.ts#rootQuantityCwt:105-117` with `CWT_PER_TONNE = 22.046226`/`CWT_PER_SHORT_TON = 20` (lines 45–47), and `src/farmbench/engine/crop-completion.ts#residueKgHaForHarvest:323-342` with `2.20462`/`907.18474`/`2.47105`.

**`--seed 1` probe:** `main.ts` (`helperSemantics.conversions`) produced `tonnesToKilograms(1.2345)=1234.5`, `hundredweightsToKilograms(2.3)=104.3262451`, `shortTonsToKilograms(1.1)=997.9032140000002`, `bushelsToKilograms('corn',1.5)=38.10175908`, `kilogramsToBushels('corn',100)=3.936826110444242` — all `isInteger: false`. `toScaledInteger(2.3,1)=2` does round. `discovery.ts` found **0 convert/scale/round tools among 408 registered tools**.

**Impact:** Prompt §3.2's "results are rounded to whole units before storage" is not implemented by the named helpers; the agent has no tool that guarantees a whole-unit t/cwt/kg conversion, and the published conversion API is advisory-only — a defect per prompt §4.

**Fix:** (1) make `convertByFactor` callers that can reach inventory use `toScaledInteger(value, 1)` and replace the inline constants in `storage.ts` and `crop-completion.ts` with the canonical converters; (2) add a read-only `convert_units` tool to `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` returning a safe-integer `roundedValue`; (3) either wire or delist the helpers in `lat.md/core-primitives.md#Units` and add a `check-unused-exports` guard for the conversion family.

---

## F3 — High: `assertSafeInteger` is not the live pre-write guard and does not enforce non-negativity

**File/symbol:** `src/farmbench/core/money.ts#assertSafeInteger:14-19` checks only `Number.isSafeInteger(value)` (line 15) and returns negatives unchanged (line 18). Its docstring says "validates integer cents" — signed money is allowed.

**Live-caller chain:** whole-tree scan found it in `core/money.ts` (internal: `moneyFromCents:10`, `addSafeIntegers:22-30`, `applyRatioHalfEven:64-75`, `allocateMoney:83-137`, `formatCents:142`), `core/units.ts:2,186,190,199,200`, `engine/financial-report.ts:186,199,201,215`, `engine/ledger.ts:166-167`, `engine/state/nav.ts:34,55-58`, and the `public/core.ts:55` re-export — **six `src/` files**. It is absent from the sale path (F1), the forward-contract path (F5), the bulk-sale path (`registry/manure.ts:64` inlines its own check), and the application-record path (F4). The hub `assertNonNegative` uses `Number.isSafeInteger` directly (`invariants.ts:962-967`), not this helper.

**`--seed 1` probe:** `main.ts` (`helperSemantics.assertSafeInteger`) → `rejectsFractional: true`, **`acceptsNegative: true`** (`assertSafeInteger(-5,'x') === -5`), `acceptsZero: true`.

**Impact:** The audit prompt's §5.5 "confirm `assertSafeInteger` is the live guard used before values are stored" is false: it is live on money/report paths only, does not reject negative values, and its one quantity-facing caller (`toScaledInteger`) has no production caller (F2).

**Fix:** (1) wire it into F1, F4, and F5 as the shared assertion; (2) add a sibling `assertNonNegativeSafeInteger` for inventory/quantity fields and use it in `invariants.ts#assertNonNegative`; (3) correct `lat.md/core-primitives.md#Money and rounding` to state its actual scope rather than implying a universal guard.

---

## F4 — Medium: per-acre rates store fractional `quantityLb` and the hub requires the float

**File/symbol:** `src/farmbench/engine/compliance.ts#completedFertilizerApplications:37-83` line 59: `const quantityLb = order.acres * order.effectData.rateLbPerAcre;` validated only by `Number.isFinite(quantityLb) || quantityLb <= 0` (line 60). `src/farmbench/engine/crop-operations.ts:173` repeats the unrounded product. `src/farmbench/engine/state/invariants.ts:266-271` requires exact float equality `application.quantityLb !== application.acres * application.rateLbPerAcre`.

**Live-caller chain:** completed `fertilize` work orders → `completedFertilizerApplications` → `nitrogenApplicationsForYear` (`compliance.ts:86-95`) → `src/farmbench/tools/registry/compliance.ts#fileAnnualNitrogenApplicationRecords:348-429` writes `annualNitrogenApplicationRecords` → `assertStateInvariants#assertComplianceState:152-319` (line 291) validates it.

**`--seed 1` probe:** `rate.ts` called `completedFertilizerApplications` with a completed fertilize order of `acres: 40.5`, `rateLbPerAcre: 100.5`: result `quantityLb: 4070.25`, `quantityLbIsInteger: false`, `quantityLbIsSafeInteger: false`. (The follow-up hub check on a hand-built filing was rejected for unrelated date/product alignment, so the finding rests on the helper output + the exact-equality invariant at lines 270–271.)

**Impact:** Stage 3's expected "non-negative integer quantity after rounding" is false for the stored application record; the invariant is written to accept the fractional product.

**Fix:** round at source in `compliance.ts:59` and `crop-operations.ts:173` (`Math.round(...)` or `toScaledInteger(...,1)`), then change `invariants.ts:266-271` to require `Number.isSafeInteger(application.quantityLb)` and compare with a rounding tolerance; add a regression test and update `lat.md/nutrient-herd-detail.md#Recommendations`.

---

## F5 — Medium: forward-contract quantity is validated as finite, not a safe integer

**File/symbol:** `src/farmbench/engine/marketing-contracts.ts#signForwardContract:169-204` lines 183–184: `!Number.isFinite(input.quantity) || input.quantity <= 0` — no safe-integer check. `src/farmbench/engine/state/invariants.ts#assertMarket:1086` uses `!Number.isFinite(contract.quantity)` and lines 1098–1103 do the same for `deliveredQuantity`/`shortfallQuantity`.

**Live-caller chain:** `src/farmbench/tools/registry/markets.ts#sign_marketing_contract:793-921` passes `numberArg(input,'qty',...)` to `signForwardContract` (line 890) → stored on `state.market.contracts` → `assertMarket:1051-1155` on every tick.

**`--seed 1` probe:** `main.ts` hub injection set `state.market.contracts = [{ quantity: 1.5, ... }]` on an otherwise valid state: `fractionalContractQuantityRejected: false` — `assertStateInvariants` accepted the fractional quantity. Direct engine source confirms only finite/positive validation. (A tool-level `sign_marketing_contract qty=1.5` probe was attempted; the six buyer ids tried were all rejected as "buyer does not offer a contract for this crop", so the tool-level path needs a valid catalog channel id to confirm — evidence here is file/symbol + hub injection.)

**Impact:** A stored quantity field the agent can influence may remain fractional, contradicting a literal reading of the safe-integer lens; no crash occurs, so it is silent.

**Fix:** require `Number.isSafeInteger` for `quantity`, `deliveredQuantity`, `shortfallQuantity`, and `grossDeliveredQuantity` in `signForwardContract` and `assertMarket`, or explicitly document contract quantities as decimal and outside the invariant. Add a seed-1 probe with a valid buyer channel id.

---

## F6 — Low: `buildObservation` omits inventory quantities/units

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667` emits no `inventory`/`lots` key; `src/farmbench/tools/registry/observe.ts#observeToolEntries` provides `get_inventory` separately (lines 333–357). `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS:318-326` does expose `unit`, `quantity`, `qty`, `quantityKg`.

**`--seed 1` probe:** `discovery.ts` → observation `keyCount: 30`, `observationHasInventory: false`, `mentionsQuantity: false`; `get_inventory` `ok: true` with `quantity`+`unit` pairs (e.g. `1000 L`, `2000 kg`). No orchestrated conversion/safe-integer field exists in the observation.

**Impact:** The agent must make a separate tool call to see quantities with units; the primary observation cannot ground a conversion decision. Functionality exists, so this is an observability gap, not a broken invariant.

**Fix:** add a capped `inventory` view to `buildObservation` carrying `{ id, productId, quantity, unit, valueCents }` plus a `safeIntegerAudit` summary; document the contract in `lat.md/tools.md#Observations`.

---

## F7 — Low: conversion helpers are published on the public barrel without a documented advisory status

**File/symbol:** `src/farmbench/public/core.ts:82-103` re-exports `bushelsToKilograms`, `kilogramsToBushels`, `hundredweightsToKilograms`, `shortTonsToKilograms`, `tonnesToKilograms`, `fromScaledInteger`, `toScaledInteger` (and `assertSafeInteger:55`) as if they were supported API, while no tool or production module consumes them (F2/F3).

**`--seed 1` probe:** tool-discovery found no conversion tool; caller scan shows only definition/re-export/test references.

**Impact:** External consumers and prompt authors can reasonably assume these helpers are the live conversion path; they are not. This is the public-surface facet of F2 rather than a separate runtime bug.

**Fix:** after wiring F2, regenerate `src/farmbench/api-manifest.json` (`bun run api:manifest`) and annotate the barrel; if left unwired, move the helpers out of the public surface or mark them `@deprecated advisory` in `lat.md/public-api.md#API surface`.

---

## F8 — Low (adjacent): fixed-seed scripted reference year aborts mid-run

**File/symbol:** `src/farmbench/runner/scripted.ts#runScriptedFarmYear` (documented at `lat.md/runner-scripts.md#Scripted farm driver:7-11` and `lat.md/validity-evidence.md#Baselines:7-11`); failure surfaces from canonical JSON serialization during settlement.

**`--seed 1` probe:** `bun run farmbench run --driver scripted_farm_year --seed 1` → exit 1, `Canonical JSON does not allow values of type undefined` (reproduced twice). The no-op driver completes 1460 ticks. **Caveat:** `stat` showed `src/farmbench/engine/crop-completion.ts` was rewritten concurrently mid-audit, so this may be a transient external edit; the tree was not mirrored because all in-process probes parsed and ran. No source was edited by this audit.

**Impact:** The documented 365-day reference artifact cannot be regenerated right now, weakening stage-8 evidence. Adjacent to the safe-integer lens but it blocks the evidence chain.

**Fix:** reproduce against a stable checkout (or after the concurrent edits settle), locate the `undefined` field in the scripted settlement path, fix it, then regenerate with `bun run reference:year` and verify with `bun run reference:check`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `sellSpotLot` accepts fractional qty; `qty=1.5` writes lot `998.5` and the next `end_phase` crashes |
| F2 | High | Documented t/cwt/bu conversion + rounding helpers have no production caller and return raw floats |
| F3 | High | `assertSafeInteger` is not the live pre-write guard and accepts negatives |
| F4 | Medium | Per-acre rate stores fractional `quantityLb` (40.5×100.5=4070.25); invariant expects the float |
| F5 | Medium | Forward-contract quantity validated finite-only; hub accepts `quantity: 1.5` |
| F6 | Low | `buildObservation` omits inventory quantities/units; only `get_inventory` shows them |
| F7 | Low | Public barrel advertises unwired conversion helpers |
| F8 | Low | Seed-1 scripted reference year aborts (`Canonical JSON … undefined`), possibly transient |
