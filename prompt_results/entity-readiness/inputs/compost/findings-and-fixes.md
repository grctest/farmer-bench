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

