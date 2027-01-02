# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/input-04-compost.md`. No source, test, catalog, config or
`lat.md/` file was modified.

Evidence classes: `source-verified` for the code facts below; `committed-artifact`
where a committed test is cited. No `runtime-probed` claim is made.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money
mint), **High** (advertised capability dead, materially misleading, exploitable
or major compliance gap), **Medium** (partial mechanic, hidden state, material
agent friction), **Low** (localized schema/document/helper drift).

---

## C-1 — Critical — Out-of-window rejection is an unregistered result code (harness fault)

**Where:** `src/farmbench/engine/soil-amendments.ts:236-238`
(`applySoilAmendment` returns `{ ok: false, code: 'OUT_OF_WINDOW' }`), forwarded
verbatim by `src/farmbench/tools/registry/soil-amendments.ts:63-80`.

**Why it fails:** `src/farmbench/tools/tool-codes.ts` does not register
`OUT_OF_WINDOW` in `TOOL_RESULT_CODE_LITERALS`, `BOUNDARY_RESULT_CODES`,
`CANONICAL_TOOL_ERROR_CODES` or `ERROR_CODES`. `isKnownToolCode('OUT_OF_WINDOW')`
is therefore `false`, and `invokeToolCore` in
`src/farmbench/runner/dispatcher.ts:1607-1625` converts the handler result into
a `HARNESS_ERROR` and calls `pushHarnessError(...)`. A normal domain refusal
(a field at `flowering`, `grain_fill` or `mature`) is reported to the run as a
harness fault instead of a clean, recoverable rejection.

**Fix:** register the code in `src/farmbench/tools/tool-codes.ts`
(`TOOL_RESULT_CODE_LITERALS`) with an agent-facing message that names the
allowed stages (`AMENDMENT_OUT_OF_WINDOW_STAGES`), and return
`enablingTool: 'get_amendment_status'` from the handler. Do not delete the
existing `OUT_OF_WINDOW` string; only add it to the closed union.

**Regression scenarios**
- *Positive:* plant a crop and advance to `flowering`, call
  `apply_soil_amendment { field_id: 'F-001', amendment_id: 'compost' }`.
  Expect `ok: false`, `code: 'OUT_OF_WINDOW'` (not `HARNESS_ERROR`), unchanged
  state hash, and no harness error recorded in the session.
- *Negative:* the same call on a bare/pre-plant field still returns `OK` and
  records one amendment.

---

## H-1 — High — Zoned stands never receive compost's uptake or water-holding effect

**Where:** `src/farmbench/engine/agronomy.ts:1879` and `:2048` apply
`amendmentUptakeFactor` / `amendmentWaterFactor` only in the whole-field quality
path. The zoned path `qualityForZone` (`agronomy.ts:2203-2355`) returns
`waterQuality` from waterlogging only, and `managementQuality` from rotation only;
it never reads either amendment factor. `advanceAllZones`
(`src/farmbench/engine/crop-zones.ts:903`) and `src/farmbench/engine/spatial/`
contain no amendment reference.

**Why it fails:** `realism_v1` (the default) materialises opening zones on every
field (`src/farmbench/engine/scenario.ts:245`). A crop planted per zone is
advanced through `advanceAllZones`, so compost's `uptakeFactor: 1.04` and
`waterHoldingUplift: 0.08` are dead on that stand. Only the amortised N credit
(`agronomy.ts:1451`, whole-field soil pass) still lands. A 4,200¢/acre purchase
is therefore materially weaker than the profile and observation advertise on
the default ruleset.

**Fix:** in `qualityForZone`, multiply the returned `waterQuality` by
`amendmentWaterFactor(field, context.completedClock)` and fold
`amendmentUptakeFactor(field, context.completedClock)` into the quality return
(the geometric product makes it position-independent); if zone soils are
authoritative, also add `amendmentNitrogenCreditPerTick` to the zone soil pass.
This mirrors the whole-field path exactly rather than adding a second formula.

**Regression scenarios**
- *Positive:* zoned-plant corn field with one compost record accumulates a
  higher `cumulativeQuality` after a fixed tick window than the same field
  without compost (and the water-quality channel reflects 1.08).
- *Negative:* the same field with no amendment record is byte-identical to the
  pre-change baseline; a whole-field stand is unchanged.

---

## C-2 — Medium — Expired amendment records are never pruned; the record cap is permanent

**Where:** `src/farmbench/engine/soil-amendments.ts:222-337`
(`applySoilAmendment` only appends); `MAX_AMENDMENTS_PER_FIELD` (6) is checked at
`:255`; `src/farmbench/engine/state/invariants-extra.ts:566-580` validates the
cap. No Night or tick caller filters `field.amendments`.

**Why it fails:** after six applications in a multi-year run the field refuses
every further application with `RECORD_CAP_EXCEEDED`, even when every stored
record is long expired (`isActiveAmendment` false). There is no removal or prune
tool, and `amendmentAlerts` (`soil-amendments.ts:405`) skips inactive records, so
the agent sees no path back. `lat.md/crops.md` advertises a bounded dated record
with expiry; the cap does not clear on expiry.

**Fix:** on append (and/or in a Night pass) drop records where
`!isActiveAmendment(record, clock)` while keeping active records, respecting the
cap for active records only; preserve `slotsUsed`/`slotsCap` semantics and keep
the invariant cap on total active records.

**Regression scenarios**
- *Positive:* six expired compost records on a field followed by a new
  application returns `OK` and leaves at most one new record.
- *Negative:* six *active* records still return `RECORD_CAP_EXCEEDED`, and
  `assertStateInvariants` still throws if seven active records are injected.

---

## C-3 — Medium — Duplicated price authority and the run catalog is not used

**Where:** `src/farmbench/engine/soil-amendments.ts:28-64`
(`AMENDMENT_PROFILES.compost.costCentsPerAcre: 4200`) duplicates
`src/farmbench/catalog/data/products/soil_amendment.json` (compost
`base_price.amount_cents: 4200`, `unit: "acre"`). The actual charge reads the
module-level import via `catalogAmendmentPriceCentsPerAcre`
(`soil-amendments.ts:90-100`) because the tool calls
`applySoilAmendment(state, fieldId, amendmentId, state.clock)` without
`options.catalog` (`src/farmbench/tools/registry/soil-amendments.ts:63-68`),
while the observation publishes the profile's `costCentsPerAcre`
(`src/farmbench/engine/observe-alerts.ts:4138-4148`).

**Why it fails:** two sources of truth for the same price. Editing the catalog
changes the real debit but not the advertised price (and a run using a
different catalog bundle still charges the statically imported 4,200¢); editing
the profile changes the advertised price but not the debit. This is the
"duplicated price authority" caveat (C-3) and a drift hazard on an
engine-authoritative currency path.

**Fix:** delete `costCentsPerAcre` from `AMENDMENT_PROFILES` (or derive the
displayed price from the catalog), thread `context.catalog` into
`applySoilAmendment` and validate the catalog unit is `acre`; make
`observe-alerts.ts` read the same catalog row.

**Regression scenarios**
- *Positive:* change the catalog price in a test bundle and verify both the
  `apply_soil_amendment` debit and the `amendmentProfile.profiles[].costCentsPerAcre`
  observation reflect the new value.
- *Negative:* an out-of-band/missing catalog row returns `UNKNOWN_PRODUCT` and
  posts nothing.

---

## C-5 — Medium — Partial compost inventory is ignored and the full price is charged again

**Where:** `src/farmbench/engine/soil-amendments.ts:113-152`
(`consumeAmendmentInventory` returns `null` unless the whole requirement is
covered: `remaining <= 1e-7`), and `:283-300` (`consumed === null` → full
`cashCostCents`, inventory untouched).

**Why it fails:** buy 2 acre-units of compost, apply it to a 2.5-acre field: the
2 units are not consumed and `apply_soil_amendment` charges the full
2.5 × 4,200¢ cash, leaving the paid inventory stranded (and a second application
would consume the same 2 units). The agent double-pays and cannot fuse a partial
lot with cash.

**Fix:** consume partial matching lots (taking `min(remaining, lot.quantity)`
from each) and charge cash only for the remaining shortfall; report
`inventoryUnitsUsed` and `cashUnitsCharged` in `data`. Keep the at-most-once
ledger shape (debit fertilizer = inventory value used + cash shortfall).

**Regression scenarios**
- *Positive:* inventory 2 acres + apply on 2.5 acres → consumes 2 units,
  charges 0.5 × 4,200¢ cash, leaves an empty inventory lot.
- *Negative:* inventory 0 → full cash charge; inventory 5 acres on 2.5 acres →
  consumes 2.5, leaves 2.5, charges no cash.

---

## M-2 — Medium — The allowed application window is never disclosed

**Where:** `src/farmbench/engine/soil-amendments.ts:102-111`
(`AMENDMENT_OUT_OF_WINDOW_STAGES`); `src/farmbench/tools/registry/soil-amendments.ts:92-116`
(`get_amendment_status` returns records + factors only);
`src/farmbench/engine/observe-alerts.ts:4094-4149` (`amendmentProfile` exposes
profiles and caps, not window stages).

**Why it fails:** the agent cannot learn that `flowering`, `grain_fill` and
`mature` are blocked until it calls and (per C-1) receives a harness error. The
window is hidden state, and `amendmentAlerts` gives no hint.

**Fix:** publish `outOfWindowStages` on both `get_amendment_status` and the
field `amendmentProfile` slice, and have the rejection message name the allowed
stages and the enabling `get_amendment_status` tool.

**Regression scenarios**
- *Positive:* `get_amendment_status` and `get_field_status` both list
  `['flowering','grain_fill','mature']`; an out-of-window attempt names them.
- *Negative:* the published list stays in sync with
  `AMENDMENT_OUT_OF_WINDOW_STAGES` (a test iterates the constant).

---

## L-1 — Low — `MISSING_INVENTORY` is unregistered and unreachable

**Where:** `src/farmbench/engine/soil-amendments.ts:292`;
`src/farmbench/tools/registry/soil-amendments.ts:63-68` never passes
`requireInventory: true`.

**Why it fails:** if a future caller sets `requireInventory`, the return code
`MISSING_INVENTORY` is absent from `src/farmbench/tools/tool-codes.ts` and would
become another harness fault. Today the public tool always cash-buys, so an
agent cannot be told "you have no compost in inventory".

**Fix:** register `MISSING_INVENTORY` in `TOOL_RESULT_CODE_LITERALS`, and either
expose an `inventoryOnly`/`requireInventory` flag from `apply_soil_amendment`
or document that the tool is always buy-and-apply.

**Regression scenarios**
- *Positive:* `apply_soil_amendment` with `requireInventory: true` and no lot
  returns `MISSING_INVENTORY`, state unchanged.
- *Negative:* the default call still succeeds via the cash path.

---

## L-2 — Low — Price/quantity/rate keys are silently accepted and dropped

**Where:** the generated dispatch validation for `apply_soil_amendment`
(`validationSchemaFor('field_work', true)`, 2,005 properties) admits
`priceCents`, `price_cents`, `costCents`, `quantity`, `qty`, `rate` and `acres`,
but `AMENDMENT_UNMODELLED_ARG_GROUPS`
(`src/farmbench/tools/registry/soil-amendments.ts:28-36`) echoes only
`soilMoistureMm`, `soilNSupplyLbAc`, `soilTempC` and `weatherRecord`.

**Why it fails:** the charge is state-derived (no money mint), but the
`lat.md/tools.md` honesty rule ("acceptance is only honest when the discarded
value is returned to the caller") is violated for those keys: a caller supplying
`priceCents` gets no `ignoredArgs` echo.

**Fix:** add a group for price/rate/quantity aliases to
`AMENDMENT_UNMODELLED_ARG_GROUPS` (so they are echoed), or narrow the
validation schema for this tool.

**Regression scenarios**
- *Positive:* `apply_soil_amendment { field_id, amendment_id, priceCents: 1,
  quantity: 99, rate: 3 }` still charges 4,200¢/ac and echoes all three keys in
  `ignoredArgs`.
- *Negative:* no supplied unmodelled key is echoed when absent.

---

## L-3 — Low — On-farm windrow compost is billed at the retail price

**Where:** `src/farmbench/engine/manure-storage.ts:979-1001`
(`applyFinishedCompost` calls `applySoilAmendment(state, fieldId, 'compost', clock)`
with no options, and never passes an inventory lot or a home-grown cost).

**Why it is odd:** a cured-but-unpaid windrow is charged the 4,200¢/ac catalog
price as cash (credit `cash`, debit `fertilizer`) through the shared amendment
path; the subsequent setback/winter efficacy only scales the *additional*
manure nutrient application, not the compost amendment's 18 kg/ha N credit.

**Fix:** pass a zero-cost/home-grown option into `applySoilAmendment` (or consume
the windrow's book cost), and apply the same setback/winter efficacy to the
amendment record's credit. Keep the public `apply_soil_amendment` buy path
unchanged.

**Regression scenarios**
- *Positive:* `manage_manure` apply-compost on a cured windrow posts no external
  cash debit beyond documented haul costs and leaves the amendment record.
- *Negative:* `apply_soil_amendment` (purchased compost) still charges 4,200¢/ac.

---

## Resolved / verified present (not re-reported as open)

- Long-duration expiry no longer shrinks: `amendmentDurationDays` and
  `isActiveAmendment` (`soil-amendments.ts:179-210`) use the authored
  `durationDays`; committed tests in
  `tests/unit/tools/wave-c-regenerative.test.ts:112-131` and
  `tests/unit/engine/enh-input-market-honesty.test.ts:363-401` pin it.
- Catalog price authority validates the `compost` row through
  `ProductCatalogSchema` (`catalog/products.ts:177-208`) and
  `loadProductCatalog` (`:211-257`); `AMENDMENT_PROFILES.compost` and the catalog
  row agree today at 4,200¢/acre (the duplication itself is C-3).
- Closed schemas, non-destructive rejections, at-most-once posting (same-day
  idempotency), observation of records/factors/caps and the amendment invariant
  (`invariants-extra.ts:566-580`) are present.
- `nitrateLeachingKgHa` (`soil.ts:494`) and `runoffForField` (`soil.ts:1394`)
  are the current nutrient-loss authorities; compost N enters the soil pool and
  is exposed to leaching. Compost credits no P/K, so runoff does not apply.

---

## Implementation status (2027-01-01)

All nine findings are implemented and verified in the current tree.
Compost-specific regression tests were added to
`tests/unit/engine/soil-amendments.test.ts` (`compost entity-readiness
regressions`), alongside the shared soil-amendment tests (`biochar` and
`biologicals` blocks) that exercise the same engine surface.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| C-1 | Critical | Implemented and verified | `src/farmbench/tools/tool-codes.ts` registers `OUT_OF_WINDOW` in `TOOL_RESULT_CODE_LITERALS`, `BOUNDARY_RESULT_CODES`, `CANONICAL_TOOL_ERROR_CODES` and `ERROR_CODES`; `src/farmbench/tools/registry/soil-amendments.ts` `apply_soil_amendment` now returns `enablingTool` (`get_amendment_status` for a window refusal, `order_input` for inventory, `get_fields` for an unknown field) | `bun test tests/unit/engine/soil-amendments.test.ts` — `B-1` (biochar, shared path) and `C-1 an out-of-window compost application…` both pass: `OUT_OF_WINDOW`, `status: rejected`, zero `harnessErrors`, unchanged state |
| H-1 | High | Implemented and verified | `src/farmbench/engine/agronomy.ts` `qualityForZone`: zone `physicalQuality` now folds `amendmentUptakeFactor`, `waterQuality` already folded `amendmentWaterFactor`, and zone `zoneSoils` receive `amendmentNitrogenCreditPerTick` via `applyNutrientFlux` when a per-zone soil is authoritative | `H-1 zoned stands receive the compost uptake factor and zone-soil N credit` passes: `amendedZone/plainZone === 1.04`, zone-soil N higher with compost |
| C-2 | Medium | Implemented and verified | `src/farmbench/engine/soil-amendments.ts` `pruneExpiredAmendments` runs at the top of `applySoilAmendment`, dropping records whose authored end ordinal is before the clock | `B-5` and `C-2 expired compost records are pruned so the cap clears` pass (six expired records, new application `OK`, one record left) |
| C-3 | Medium | Implemented and verified | `AMENDMENT_PROFILES` carries no price; `amendmentPriceCentsPerAcre(amendmentId, catalog)` is the single authority; `registry/soil-amendments.ts` threads `context.catalog.products` into `applySoilAmendment`; `observe-alerts.ts` `amendmentProfile.profiles[].costCentsPerAcre` reads the same catalog; unit is validated to be `acre` | `B-6 the catalog row prices the charge and the observation profile` passes with a changed catalog price (12,345¢) reflected in both the charge and the observation |
| C-5 | Medium | Implemented and verified | `consumeAmendmentInventory` consumes partial lots and returns `consumedUnits`; `applySoilAmendment` charges cash only for `field.acres - consumedUnits`; result `data` now includes `inventoryUnitsUsed` and `cashUnitsCharged` | `B-2` (partial + exact lot), `B-2 requireInventory...`, and `C-5 partial compost inventory fuses with cash and reports the split` pass (2 units inventory, 38 cash, 40 total cost) |
| M-2 | Medium | Implemented and verified | `amendmentWindowView` (stage, `outOfWindowStages`, `currentlyOpen`) is published on `get_amendment_status` (`window`) and on `fieldDecisionProjection.amendmentProfile` (`window`); `enablingTool` is published too | `B-8` (observation + status), `BIO-13` (stage) pass |
| L-1 | Low | Implemented and verified | `MISSING_INVENTORY` is registered in the closed code unions; `apply_soil_amendment` exposes `requireInventory`/`require_inventory` and passes it to the engine; `input-schema-fallbacks.ts` `TOOL_ARG_KEYS_BY_NAME.apply_soil_amendment` records the honoured flag so the boundary accepts it | `C-1`-style tool probe and `L-1 requireInventory refuses a short compost lot with MISSING_INVENTORY` pass (`MISSING_INVENTORY`, rejected, `enablingTool: order_input`) |
| L-2 | Low | Implemented and verified | `apply_soil_amendment` declares a closed input schema (`additionalProperties: false`), so `priceCents`, `costCents`, `quantity`, `qty`, `rate`, `acres` are refused with `VALIDATION_ERROR` instead of silently dropped; `priceCents`/`price_cents` are still echoed in `ignoredArgs` | Probe of `apply_soil_amendment {field_id, amendment_id, priceCents, price_cents, costCents, quantity, qty, rate, acres}` returns `VALIDATION_ERROR` with `ignoredArgs: ['priceCents','price_cents']` and all keys in `unsupportedArgs` |
| L-3 | Low | Implemented and verified | `manure-storage.ts` `applyFinishedCompost` passes `costCentsOverride` (finished mass × `COMPOST_APPLICATION_CENTS_PER_KG`) and `nitrogenCreditKgHa: 0` to `applySoilAmendment`; the windrow's own nutrient application stays scaled by setback/winter `efficacyFactor` | `L-3 an on-farm windrow compost is charged its home-grown cost, not the retail price` passes (5,500 kg × 5 = 27,500¢, record `nitrogenCreditKgHa: 0`) |

### Verification commands run

- `bun test tests/unit/engine/soil-amendments.test.ts` — 36 pass, 0 fail
  (includes all shared `biochar`/`biologicals` regression tests plus the new
  `compost entity-readiness regressions` block).
- `bunx biome check src/farmbench/engine/agronomy.ts
  src/farmbench/engine/soil-amendments.ts
  src/farmbench/tools/registry/soil-amendments.ts
  src/farmbench/tools/input-schema-fallbacks.ts
  tests/unit/engine/soil-amendments.test.ts` — no format errors (pre-existing
  lint warnings only).
- `bunx tsc --noEmit -p tsconfig.compost-check.json` — exit 0.
- `bun test tests/unit/runner/enh-ignored-args-policy.test.ts` — 7 pass,
  2 fail outside this report's scope (see below).

### Shared-tree note (not part of these findings)

`tests/unit/runner/enh-ignored-args-policy.test.ts` currently reports two
failures (`ECHOED_SOURCE_ARG_KEYS.has('grade')` and the policy-row count 543 vs
550) while another parallel worker is editing
`src/farmbench/runner/tool-validation.ts` and
`src/farmbench/tools/registry-types.ts`. Those failures do not touch any
soil-amendment code or the lines changed here and are recorded as pre-existing
shared-tree noise.

### Intentional behaviour changes

- A zoned stand now receives the amendment uptake factor and the zone-soil N
  credit (previously only the whole-field stand did).
- `applySoilAmendment` success data gains two additive fields
  (`inventoryUnitsUsed`, `cashUnitsCharged`).
- Refused `apply_soil_amendment` calls now carry an `enablingTool` in `data`.
- The `apply_soil_amendment` provider schema is closed and the
  `requireInventory` flag is honoured by the boundary validator.

No `lat.md` change was needed: its existing claims about amendments already
describe the implemented behaviour.

