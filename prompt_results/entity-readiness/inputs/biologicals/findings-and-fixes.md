# Findings and fixes

Re-derived from the current tree on 2026-12-29 for
`prompts/plan-prompt/input-06-biologicals.md` (entity
`mycorrhizal_inoculant / seed_treatment`).

Evidence classes: `source-verified` for all findings below; no `runtime-probed`
claims. IDs BIO-1/2/3/4/9 are carried forward from the prompt notes and
re-checked against today's source.

## Summary

| ID | Severity | Status | Title |
|---|---|---|---|
| BIO-1 | High | Open | Out-of-window (and `MISSING_INVENTORY`) result codes are unregistered → `HARNESS_ERROR` |
| BIO-10 | High | Open | Treated-seed / prepaid `seed_treatment` path has no production writer (dead capability) |
| BIO-2 | Medium | Open (latent) | `recordPrepaidAmendment` bypasses the 6-record cap |
| BIO-3 | Medium | Open | Expired amendment records are never pruned; the lifetime 6-slot cap permanently blocks a field |
| BIO-4 | Medium | Open | Economics not evidenced; source arithmetic puts max yield uplift below cost |
| BIO-12 | Medium | Open | Partial amendment inventory is silently ignored and the full cost is charged to cash |
| BIO-13 | Medium | Open | Application window / stand stage not surfaced by status or observation |
| BIO-9 | Low | Open | Amendment tool schemas over-advertise unrelated keys; `inventoryLotId` is advertised but unread |
| BIO-14 | Low | Open | `soil-amendments.ts` reads the baked catalog file instead of the run catalog bundle |
| BIO-15 | Low | Open | `amendment:over_applied` alert points its enabling tool at `apply_soil_amendment` |
| BIO-16 | Low | Open | Generated amendment schemas declare no required fields |
| BIO-17 | Low | Open | Amendment invariant does not validate `appliedYearIndex` / `durationDays` / `untilYearIndex` |

---

## BIO-1 — Out-of-window refusal returns an unregistered code (High)

- **What:** `applySoilAmendment` returns `{ok:false, code:'OUT_OF_WINDOW'}` when
  `amendmentApplicationInWindow` is false (`src/farmbench/engine/soil-amendments.ts:237`).
  `OUT_OF_WINDOW` (and `MISSING_INVENTORY` at `soil-amendments.ts:292`) is not
  listed in `TOOL_RESULT_CODE_LITERALS`, `CANONICAL_TOOL_ERROR_CODES`,
  `BOUNDARY_RESULT_CODES` or `ErrorCode`. The dispatcher rejects it:
  `isKnownToolCode(result.code)` is false (`src/farmbench/runner/dispatcher.ts:1615`),
  so it pushes a harness fault and returns `HARNESS_ERROR` with `harness: true`.
- **Impact:** an ordinary, recoverable out-of-window attempt is reported as a
  harness fault, polluting harness-fault metrics and misguiding the agent.
- **Fix:** add `'OUT_OF_WINDOW'` and `'MISSING_INVENTORY'` to
  `TOOL_RESULT_CODE_LITERALS` in `src/farmbench/tools/tool-codes.ts` (and
  `src/farmbench/core/errors.ts` if the engine code should be a canonical
  `ErrorCode`), so `isKnownToolCode` and `toolStatusForCode` classify them as
  `rejected`. Alternatively add a canonical mapping in
  `LEGACY_TOOL_CODE_ALIASES` (e.g. → `VALIDATION_ERROR` with `rawCode`).
- **Regression — positive:** construct a field whose stand stage is `flowering`
  and call `apply_soil_amendment`; expect `code: 'OUT_OF_WINDOW'`, status
  `rejected`, unchanged `stateHash`, no harness-fault entry.
- **Regression — negative:** ensure an unknown code such as `'DRAGON'` still
  produces `HARNESS_ERROR` (the boundary must keep failing closed).

## BIO-10 — Treated-seed `seed_treatment` path is dead (High)

- **What:** `applyPlantCompletion` reads `plantedSeedLot.seedTreatment`
  (`src/farmbench/engine/crop-completion.ts:1268`) and calls
  `recordPrepaidAmendment(..., 'seed_treatment', ...)` (`:1269`). No code in
  `src/farmbench/` ever writes `SeedLotState.seedTreatment`: the only
  occurrences are the type declaration (`crop-completion.ts:110`) and the read.
  `order_input` never creates a treated seed lot, and the catalog seed rows carry
  no treatment field.
- **Impact:** the advertised catalog note ("applied at planting from a treated
  seed lot") and `lat.md/crops.md` claim cannot be reached. `seed_treatment` is
  usable only through the generic `apply_soil_amendment` tool, not through the
  treated-seed workflow; the "no second charge" fix cannot be exercised.
- **Fix:** either (a) add a coded treatment option to `order_input` /
  `placeInputOrder` / `mintOrderedSeedLot` that sets `seedTreatment` and prices
  the treatment once at purchase, or (b) remove the dead `seedTreatment` seam
  and reword the catalog `notes` and `lat.md/crops.md` to state that
  `seed_treatment` is applied through `apply_soil_amendment` only. Whichever is
  chosen, the type seam and docs must agree.
- **Regression — positive:** order a treated seed lot, plant it, and assert one
  `seed_treatment` record exists on the field with `costCents === 0` at planting
  and the treatment charge already booked at order time.
- **Regression — negative:** planting an untreated seed lot must not create any
  `seed_treatment` amendment record.

## BIO-2 — Prepaid path bypasses the record cap (Medium, latent)

- **What:** `recordPrepaidAmendment`
  (`src/farmbench/engine/soil-amendments.ts:440`) appends a record with no
  `records.length >= MAX_AMENDMENTS_PER_FIELD` check, unlike
  `applySoilAmendment` (`:247`). The invariant
  (`src/farmbench/engine/state/invariants-extra.ts:567`) throws when the count
  exceeds 6, so once a writer exists a planting could fail dispatch with
  `INVARIANT_VIOLATION`.
- **Impact:** latent state-cap violation on the (currently dead) prepaid path.
- **Fix:** in `recordPrepaidAmendment`, return `state` unchanged (or refuse) when
  `records.length >= MAX_AMENDMENTS_PER_FIELD`; consider pruning inactive records
  in the same helper (see BIO-3).
- **Regression — positive:** with 6 existing amendment records on a field,
  calling `recordPrepaidAmendment` must not add a seventh record.
- **Regression — negative:** with 5 records it must add the prepaid record.

## BIO-3 — Expired records never pruned; field permanently capped (Medium)

- **What:** `applySoilAmendment` counts raw `records.length` against
  `MAX_AMENDMENTS_PER_FIELD` (`soil-amendments.ts:247`); no code path removes
  inactive records. `isActiveAmendment` only ignores them when computing
  factors. After six lifetime applications the field returns
  `RECORD_CAP_EXCEEDED` forever, even when every record has expired.
- **Impact:** repeatability across seasons is lost; the agent receives
  `RECORD_CAP_EXCEEDED` with no enabling tool or path forward.
- **Fix:** in `applySoilAmendment` (before the cap check), drop records that are
  not active (`!isActiveAmendment(record, clock)`) when computing the next
  `records` array, or allow replacing the oldest inactive record. Keep the
  invariant's ≤6 bound.
- **Regression — positive:** fill a field to 6 records, advance the clock past
  all durations, then apply again — it must succeed and the store must remain ≤6.
- **Regression — negative:** with 6 *active* records, a seventh must still be
  refused with `RECORD_CAP_EXCEEDED`.

## BIO-4 — Economics not evidenced; source arithmetic negative (Medium)

- **What:** the amendment's only yield channel is `physicalQuality`, weighted
  0.13 (corn) / 0.15 (soybean) in `CROP_STRESS_WEIGHTS`
  (`src/farmbench/engine/phenology.ts`), entering the season score as a
  geometric mean (`dailyQualityProduct` / `seasonQualityIndex`). The best-case
  yield uplift is `1.12^(0.13)` = +1.48% corn and `1.12^(0.15)` = +1.71%
  soybean; at catalog prices (460¢/bu corn, 1,150¢/bu soybean; ceilings 220 and
  70 bu/ac) that is 1,502¢/ac and 1,380¢/ac against a 2,600¢/ac (2,418¢ bulk)
  cost. Seed treatment is worse (+0.64% → 644¢/ac vs 1,500¢/ac).
- **Impact:** agents optimizing profit will rationally avoid the input; the
  entity is technically supported but economically unattractive. This arithmetic
  is an upper bound (the `[0,1]` clamp only reduces it) and is not a runtime
  result.
- **Fix:** either recalibrate `AMENDMENT_PROFILES` (raise uptake factor or add a
  distinct yield/quality channel so biologicals can pay back) or update catalog
  pricing/provenance to reflect the intended use, and add a published
  cost/benefit note in `lat.md/crops.md`. Re-baseline with a fixed-seed probe
  before changing numbers.
- **Regression — positive:** a fixed-seed corn season with one mycorrhizal
  application should show a non-zero terminal-NAV delta and record the realized
  yield delta; the test should pin both the uplift and the cost.
- **Regression — negative:** removing the application must reproduce the
  unamended yield/NAV baseline bit-for-bit.

## BIO-12 — Partial inventory is silently ignored (Medium)

- **What:** `consumeAmendmentInventory` (`soil-amendments.ts:113`) returns `null`
  unless the farm holds *at least* `field.acres` acre-units. In
  `applySoilAmendment` (`:284`), `consumed` becomes `null` and the full cash
  cost is charged while the partial lot stays untouched. There is no
  `INSUFFICIENT_INVENTORY` rejection and no signal in the result.
- **Impact:** an agent that bought part of what it needs pays cash for the whole
  field and keeps the unused lot, without knowing. Hidden state / double spend.
- **Fix:** when an inventory lot exists for the amendment but the total quantity
  is below `field.acres`, either (a) top up the remainder from cash and consume
  the lot (using both sources), or (b) return a `requireInventory`-style rejection
  with `requiredUnits`/`availableUnits`; at minimum, report the partial-consume
  decision in the result data.
- **Regression — positive:** with 20 acre-units on a 40-acre field and the
  consume-or-reject contract chosen, the accounting must balance and the result
  must state which source paid.
- **Regression — negative:** with 0 inventory the existing full-cash path must
  remain unchanged.

## BIO-13 — Window and stand stage are not disclosed (Medium)

- **What:** `get_amendment_status` (`tools/registry/soil-amendments.ts:85`) and
  the `amendmentProfile` observation (`observe-alerts.ts:4093`) publish caps,
  factors, profiles and remaining days, but not `AMENDMENT_OUT_OF_WINDOW_STAGES`,
  the current `field.cropStand.stage`, or an `inWindow` boolean.
- **Impact:** an agent cannot see why an application is refused or plan around
  the window without inferring it from the stand stage.
- **Fix:** add `inWindow` and `allowedStages` (and the current `stage`) to the
  `get_amendment_status` response and to `amendmentProfile`.
- **Regression — positive:** on a flowering stand, `get_amendment_status` must
  report `inWindow: false` with `stage: 'flowering'`; on a vegetative stand,
  `inWindow: true`.
- **Regression — negative:** a field with no stand must report `stage: null` and
  `inWindow: true` (matching `amendmentApplicationInWindow`).

## BIO-9 — Schema over-advertisement (Low)

- **What:** `exportToolSchemas()` exposes ~30 unrelated properties on
  `apply_soil_amendment` (e.g. `animal_id`, `colony_id`, `contract_id`,
  `herd_id`, `loan_id`, `machine_id`, `order_id`, `policy_id`, `premises_id`,
  `program_id`, `supplier_id`, `work_order_id`, `worker_id`, `year_index`,
  `zone_id`) and advertises `inventoryLotId`, which the handler never reads
  (`tools/registry/soil-amendments.ts` calls `applySoilAmendment` with no
  options). `get_amendment_status` similarly advertises unrelated keys.
  Source: generated fallback schema (`registry.ts:449`).
- **Impact:** provider schema noise; an agent may pass `inventoryLotId`
  expecting lot selection and see it silently ignored.
- **Fix:** add `apply_soil_amendment` and `get_amendment_status` entries to
  `TOOL_ARG_KEYS_BY_NAME` (or give them a hand-written closed `inputSchema`)
  restricted to `fieldId`/`field_id` and `amendmentId`/`amendment_id` (plus the
  explicitly echoed unmodelled groups); either wire `inventoryLotId` or remove
  it.
- **Regression — positive:** the exported schema for `apply_soil_amendment`
  contains only the amendment arguments (and the explicitly documented ignored
  args); a call with `animal_id` is a validation error.
- **Regression — negative:** a call with `fieldId`/`amendmentId` still succeeds.

## BIO-14 — Static catalog import bypasses the run catalog (Low)

- **What:** `soil-amendments.ts` imports
  `../catalog/data/products/soil_amendment.json` at module load and
  `applySoilAmendment` reads that file rather than the run's `context.catalog`
  (the tool handler does not pass `options.catalog`).
- **Impact:** a run using a custom/alternate catalog bundle would still price
  amendments from the shipped file.
- **Fix:** thread `context.catalog.products` into `applySoilAmendment` via
  `options.catalog` from the tool handler, defaulting to the imported file.
- **Regression — positive:** with a test catalog that overrides the
  `mycorrhizal_inoculant` acre price, the charge must follow the override.
- **Regression — negative:** with the default catalog the charge equals 2,600¢/ac.

## BIO-15 — Over-application alert enabling tool is wrong (Low)

- **What:** `amendmentAlerts` (`soil-amendments.ts:411`) sets
  `enablingTool: 'apply_soil_amendment'` for the `amendment:over_applied` alert,
  which invites the agent to repeat the stacking that caused the penalty.
- **Fix:** set the enabling tool to `get_amendment_status` (or omit it / use the
  status tool) for the over-applied alert; keep `apply_soil_amendment` for the
  expiry alert.
- **Regression — positive:** the over-applied alert's `enablingTool` is
  `get_amendment_status`; the expiring alert keeps `apply_soil_amendment`.
- **Regression — negative:** the alert ids and severities are unchanged.

## BIO-16 — Generated schemas declare no required fields (Low)

- **What:** the exported schemas for both amendment tools have no `required`
  list; a call missing `fieldId` returns `UNKNOWN_FIELD` and a call missing
  `amendmentId` returns `UNKNOWN_PRODUCT` instead of `VALIDATION_ERROR`.
- **Fix:** add `apply_soil_amendment: [['fieldId','field_id'],['amendmentId','amendment_id']]`
  to `REQUIRED_TOOL_ARGS` in `src/farmbench/tools/registry.ts`, and
  `get_amendment_status: [['fieldId','field_id']]`.
- **Regression — positive:** a call without `amendmentId` is `VALIDATION_ERROR`
  and does not reach the engine.
- **Regression — negative:** a complete call still returns `OK`.

## BIO-17 — Invariant does not validate the new record fields (Low)

- **What:** `invariants-extra.ts:566` validates `appliedDay`, `untilDay` and the
  amendment id, but not `appliedYearIndex`, `durationDays` or `untilYearIndex`
  (which `isActiveAmendment` now relies on).
- **Fix:** extend the invariant to require safe-integer `appliedYearIndex` ≥ 0,
  finite `durationDays` in `[0, 730]`, and `untilYearIndex` consistent with
  `appliedYearIndex + appliedDay + durationDays`.
- **Regression — positive:** a tampered record with a negative `durationDays` or
  non-integer `appliedYearIndex` fails `assertStateInvariants`.
- **Regression — negative:** a record produced by `applySoilAmendment` passes.

## Cross-check: prior caveats

| Prior ID | Prompt note | Current status |
|---|---|---|
| BIO-1 | unregistered `OUT_OF_WINDOW` rejection | **Open** (confirmed; also `MISSING_INVENTORY`) |
| BIO-2 | prepaid planting bypasses cap | **Open, latent** (path itself dead — BIO-10) |
| BIO-3 | expired records never pruned | **Open** |
| BIO-4 | economics not evidenced | **Open** (source arithmetic now quantified) |
| BIO-9 | schema over-advertisement | **Open** |

Resolved per prompt notes and re-confirmed in source: treated-seed double charge
is absent from the current code (only one ledger posting), catalog price is the
charging authority, schemas are closed, rejections are non-destructive, and
invariant coverage exists.

---

## Implementation status (2026-12-29, post-remediation)

All findings below were re-verified against the current tree before editing: BIO-1,
BIO-3, BIO-9, BIO-12, BIO-14 and BIO-17 were already resolved by earlier
remediation in the shared tree and are recorded here as verified, not re-fixed.
The remaining open items (BIO-2, BIO-4, BIO-10, BIO-13, BIO-15, BIO-16) were
implemented in this pass.

| ID | Severity | Status | Files / symbols changed |
|---|---|---|---|
| BIO-1 | High | Implemented and verified (pre-existing) | `src/farmbench/tools/tool-codes.ts` — `OUT_OF_WINDOW` and `MISSING_INVENTORY` are registered in `TOOL_RESULT_CODE_LITERALS` and `DOMAIN_REJECTION_CODES` |
| BIO-10 | High | Implemented and verified | `src/farmbench/engine/input-market.ts` (`SeedLotOrderOptions.seedTreatment`, `SeedTreatmentCharge`, `mintOrderedSeedLot`, `placeInputOrder`), `src/farmbench/tools/registry/inputs.ts` (`order_input`, `seedUnitsPerAcreForCrop`), `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME.order_input`, boolean arg table) |
| BIO-2 | Medium | Implemented and verified | `src/farmbench/engine/soil-amendments.ts#recordPrepaidAmendment` (prune + cap guard) |
| BIO-3 | Medium | Implemented and verified (pre-existing) | `src/farmbench/engine/soil-amendments.ts#pruneExpiredAmendments` called from `applySoilAmendment` and now from `recordPrepaidAmendment` |
| BIO-4 | Medium | Implemented and verified (documented + bounded) | `lat.md/crops.md` § "Soil amendments and biologicals" cost/benefit note; regression test pins the uplift bound and the cost |
| BIO-12 | Medium | Implemented and verified (pre-existing) | `src/farmbench/engine/soil-amendments.ts#consumeAmendmentInventory` + `applySoilAmendment` cash top-up |
| BIO-13 | Medium | Implemented and verified | `src/farmbench/engine/soil-amendments.ts#amendmentWindowView` now publishes `stage`; surfaced in `get_amendment_status` and `amendmentProfile` |
| BIO-9 | Low | Implemented and verified (pre-existing) | `src/farmbench/tools/registry/soil-amendments.ts` hand-written closed schemas; `inventoryLotId`/`requireInventory` wired to `applySoilAmendment` |
| BIO-14 | Low | Implemented and verified (pre-existing) | `src/farmbench/tools/registry/soil-amendments.ts` passes `context.catalog.products`; `soil-amendments.ts#amendmentPriceCentsPerAcre` accepts the run catalog |
| BIO-15 | Low | Implemented and verified | `src/farmbench/engine/soil-amendments.ts#amendmentAlerts` — over-application alert now names `get_amendment_status` |
| BIO-16 | Low | Implemented and verified | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` entries for `apply_soil_amendment` and `get_amendment_status` |
| BIO-17 | Low | Implemented and verified (pre-existing) | `src/farmbench/engine/state/invariants-extra.ts` validates `appliedYearIndex`, `durationDays`, `untilYearIndex` |

### Evidence per finding

- **BIO-1** — `tests/unit/engine/soil-amendments.test.ts` › "B-1 an out-of-window
  application is a rejected domain code, not a harness error": `code
  'OUT_OF_WINDOW'`, `status 'rejected'`, zero `session.harnessErrors`. Probe
  re-run shown in [verification.md](verification.md).
- **BIO-10** — `tests/unit/engine/soil-amendments.test.ts` › "BIO-10 order_input
  prices a treated seed lot once at purchase" (40-acre corn order: `costCents`
  includes `seedTreatmentCents = 40 × 1500 = 60,000`; the scheduled lot carries
  `seedLot.seedTreatment === true`) and "BIO-10 an untreated seed order carries no
  seed-treatment charge" (negative arm). Planting-side consumption is pinned by
  `tests/unit/final-pest-inputs.test.ts` › "final inputs: seed treatment rides
  the seed lot into planting".
- **BIO-2** — `tests/unit/engine/soil-amendments.test.ts` › "BIO-2 the prepaid
  planting path shares the six-record cap" (6 active records → no seventh;
  5 → sixth added, `assertStateInvariants` passes) and "BIO-2 the prepaid path
  frees expired slots before the cap check".
- **BIO-3** — "B-5 expired records are pruned so the lifetime cap unlocks the
  field".
- **BIO-4** — "BIO-4 the biological uplift reaches a bounded share of harvest
  yield" pins `1.12^0.13 − 1 = 1.48%` and the zero-gain case when physical
  quality is already 1; the cost/benefit paragraph in `lat.md/crops.md` publishes
  the bound against the 2,600¢/acre catalog price. No number was recalibrated:
  the 2,600¢/1,500¢ catalog prices and the 1.12/1.05 uptake factors are the
  entity's published identity (see `prompts/plan-prompt/input-06-biologicals.md`).
  **Intentional behaviour change:** none; the finding becomes a published,
  documented calibration statement (biologicals are stress-mitigation inputs).
- **BIO-12** — "B-2 partial inventory tops up cash instead of re-charging the
  whole field", "B-2 an exact inventory lot removes the cash charge entirely",
  "B-2 requireInventory refuses a short lot with MISSING_INVENTORY".
- **BIO-13** — "BIO-13 the window view publishes the current stand stage" and
  "BIO-13 get_amendment_status reports the stage on a flowering stand".
- **BIO-9** — exported schema probe (see verification.md): `apply_soil_amendment`
  advertises only `fieldId`/`field_id`/`amendmentId`/`amendment_id`/
  `inventoryLotId`/`inventory_lot_id`/`requireInventory`/`require_inventory`/
  `dry_run`; "B-7 inventoryLotId selects the named lot through the tool".
- **BIO-14** — "B-6 the catalog row prices the charge and the observation
  profile".
- **BIO-15** — "BIO-15 the over-application alert points at the status read, not
  the apply" (also asserts the expiring alert keeps `apply_soil_amendment` and
  the severity is unchanged).
- **BIO-16** — "BIO-16 a missing amendmentId is a validation error, not a domain
  code"; probe: missing `fieldId` on `get_amendment_status` → `VALIDATION_ERROR`.
- **BIO-17** — "B-10 invariants reject bad duration and mismatched
  untilYearIndex".

### Environment blocker (recorded, not a finding)

A full fixed-seed `crops-only-year` dispatcher probe could not be run: importing
`src/farmbench/runner/scenario-library.ts` currently throws
`ReferenceError: Cannot access 'FROST_CROP_HARDINESS_C' before initialization`
at `src/farmbench/engine/water-rights.ts:1387` (latent module cycle in the shared
tree, reproduced twice on 2026-12-29). Every claim above is therefore verified by
narrow unit-level and dispatcher-level tests instead of a season sweep.
