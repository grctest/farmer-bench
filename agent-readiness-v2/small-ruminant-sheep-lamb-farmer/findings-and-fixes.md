# Findings and fixes — small-ruminant sheep / lamb farmer (v2)

Severity: **S1 = blocker** (terminates a run, blocks the agent at the tool boundary,
or destroys economic validity); **S2 = major** (advertised sheep action is a dead end
or actively misinforms); **S3 = minor/moderate** (visibility, calibration or
documentation gap). Each v1 finding is re-derived against the current tree; v1 line
numbers were not trusted. All probes use `createRun({seed:'1'})` → `createSession` →
`invokeTool` with no live provider.

## Summary table

| ID | Sev | v1 finding | Current status |
|---|---|---|---|
| F1 | S1 | same-day `order_input` duplicate notice id crash | **FIXED** |
| F2 | S1 | `buy_livestock` schema omits `species`/`head` | **FIXED** |
| F3 | S1 | buy→weigh→cull nets ~$105,925 (500 kg sheep) | **FIXED** |
| F4 | S1 | shearing double-credits wool via two ungated paths | **FIXED** |
| F5 | S1 | no genuine lamb producer; wool relabelled as lamb | **FIXED** |
| F6 | S2 | booked `hoof_trim` session never completes | still-open |
| F7 | S2 | `walk_guardian_dogs` unreachable | still-open |
| F8 | S2 | `checkRotation`/`grazePaddock` unreachable | still-open |
| F9 | S2 | overstocking condition penalty sign inverted | still-open |
| F10 | S2 | feed/water reserve vs care ledger split | still-open |
| F11 | S3 | orientation hides sheep dues; alerts name no tool | still-open |
| F12 | S3 | skill gate inert; per-head costs; no species gate | still-open |
| F13 | S3 | `vaccineEfficacy` display-only | still-open |
| F14 | S3 | `buy_livestock` ignores facility headroom | still-open |
| F15 | S3 | processor capacity not enforced; sheep age | still-open |
| F16 | S3 | forage advisory; duplicate constants; write-only fields | still-open |
| N1 | S3 | drench withdrawal undisclosed; dual cull path split | still-open (NEW) |
| N2 | S3 | `manage_predation install` undocumented `controlId` | still-open (NEW) |

---

## FIXED v1 blockers

### F1 — S1 FIXED: same-day input orders no longer crash the run

- **v1 claim:** two `order_input` calls on a rationed day emitted duplicate
  `NOTICE-INPUT-ETA-*`, throwing `state contains duplicate notice IDs` on the next
  tick (`src/farmbench/tools/registry/inputs.ts`).
- **Current evidence:** the ETA notice is built with `uniqueNoticeId(...)`
  (`src/farmbench/tools/registry/inputs.ts:268`; helper `src/farmbench/core/ids.ts:116`).
  Seed-1 probe: `order_input {product:'sheep-mineral',quantity:100}` then
  `order_input {product:'hay',quantity:100}` on the same day both returned `OK` with
  distinct order ids (`PO-000003`, `PO-000004`) and distinct notice ids; the following
  `end_phase` cascade to day 2 succeeded. Covered by
  `tests/unit/engine/tier0-notice-id.test.ts` per `implementation-status.md`.
- **Status:** FIXED. No further action for the sheep branch.

### F2 — S1 FIXED: `buy_livestock` expressible from the advertised schema

- **v1 claim:** the fallback schema for `buy_livestock` omitted `species`/`head`,
  so a native tool caller could not buy sheep.
- **Current evidence:** `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS`
  (`src/farmbench/tools/input-schema-fallbacks.ts:24,145-151`) — containing
  `species`, `speciesId`, `head`, `headCount` — into every generated fallback schema;
  `registry.ts:224-228,343-346` uses it as the advertised `inputSchema`. Probe:
  `providerVisibleTools()` `buy_livestock.inputSchema.properties` includes all four
  keys. `buy_livestock {species:'sheep',head:20}` → `OK H-002`.
- **Status:** FIXED (Wave A fix, `implementation-status.md`).

### F3 — S1 FIXED: buy→weigh→cull valuation exploit closed

- **v1 claim:** `runWeighSession` defaulted to 500 kg, so buy→weigh→cull netted
  ~+$105,925 in one morning.
- **Current evidence:** `runWeighSession` now defaults to
  `DEFAULT_CULL_WEIGHT_KG[herd.speciesId]`
  (`src/farmbench/engine/herd-work.ts:184-186`; baseline `livestock-breeding.ts:109,150`).
  Both cull paths settle at catalog-derived value with caller price marks ignored
  (`src/farmbench/tools/registry/animal-care.ts` cull handler;
  `src/farmbench/tools/livestock/registry-livestock.ts:1082-1105`). `arrivalStandstill`
  is wired in the `manage_livestock action:'sell'` path (`registry-livestock.ts:1130-1144`).
  Probe: buy 5 sheep ($1,250) → weigh → `avgWeightKg 82` → `cull_livestock 5` →
  `payoutCents 126309` (~$1,263), roughly break-even.
- **Status:** FIXED economically. Residual N1 below: the dedicated `cull_livestock`
  tool does not apply standstill (both paths are price-safe).

### F4 — S1 FIXED: one wool clip per flock-year

- **v1 claim:** `shear_wool` and `husbandry_task shear` were independent, using
  different stamps and constants, so one flock produced ~299 lb and two labour
  regimes.
- **Current evidence:** both paths share `woolLastShearYearIndex`.
  `shearWool` checks and sets it (`src/farmbench/engine/animal-enterprises.ts:122,129`);
  `husbandry_task shear` checks it before adding `productUnits` and sets it
  (`src/farmbench/tools/registry/animal-care.ts:269-292`). `lat.md/livestock-systems.md#Routine procedures`
  documents the shared gate. Probe: `shear_wool` → `OK 154 lb` lot,
  `woolLastShearYearIndex=0`; a same-year `husbandry_task shear` added **no** second
  clip (`productUnits` stayed 0).
- **Status:** FIXED (double-credit). Residual S3: constants still differ
  (`WOOL_KG_PER_HEAD = 3.5` vs `WOOL_LB_PER_SHEEP_SHEARING = 8`) and only the care
  path stamps heat-relief (`care.lastShearDay`); `shear_wool` alone gives no relief.

### F5 — S1 FIXED: genuine lamb producer; no wool→lamb relabeling

- **v1 claim:** `lamb` existed in the catalog but no code minted a lamb lot; the only
  way to "sell lamb" was to relabel shearing output held in a shared `productUnits` pool.
- **Current evidence:**
  - `process_livestock` (`src/farmbench/tools/registry/animal-care.ts:738-905`) mints
    a catalog-priced inventory lot using `CULL_PRODUCT_BY_SPECIES.sheep = 'lamb'`
    (`src/farmbench/engine/animal-enterprises.ts:29`).
  - `collect` is restricted to a species' daily outputs
    (`DAILY_COLLECT_PRODUCTS.sheep = ['wool']`,
    `src/farmbench/tools/livestock/registry-livestock.ts:150-183,478-488`); lamb is
    rejected with `enablingTool:'process_livestock'`.
  - A per-product unit seam (`productUnitsByProductId`) separates daily from
    cull/meat products (`registry-livestock.ts:163-201`; `implementation-status.md`
    "Closed since the audit").
  - Probe: `collect product:'lamb'` → `VALIDATION_ERROR`; `process_livestock 2 head`
    → `OK lamb lot 353 lb, valueCents 63540, priceSource:'catalog'`;
    `sell_product lamb` → `OK revenueCents 958, residueTested:true`.
- **Status:** FIXED. Note on the brief's "productUnits pool still open": the shared
  pool is still *adopted* for a species with a single daily product
  (`registry-livestock.ts:177-181`), but cross-product relabeling is blocked, so for
  sheep there is no remaining exploit. The "per-product seam needed" note is stale
  for this scenario.

---

## STILL-OPEN v1 findings

### F6 — S2 still-open: hoof-trim herd-work session is a paid dead end

- **Evidence:** `hoof_trim` is bookable in `HERD_WORK_KINDS`
  (`src/farmbench/engine/herd-work.ts:16-19`, 3,000¢), but `manage_herd_work`'s switch
  handles only `schedule|weigh|drench|status`
  (`src/farmbench/tools/registry/herd-work.ts:44-115`) and no `runHoofTrimSession`
  exists. Probe: schedule → `OK`, `action:'hoof_trim'` and `action:'trim'` →
  `VALIDATION_ERROR`, session stays `complete:false`, `herdWorkAlerts` keeps emitting
  "hoof_trim session due" (`herd-work.ts:325-343`).
- **Fix:** add a `trim` action + `runHoofTrimSession` that stamps care `foot_trim` and
  completes the session, or remove `hoof_trim` from `HERD_WORK_KINDS` and its
  description. The procedure is available via `manage_livestock hoof_trim`, so this
  is a dead end, not a lost capability.

### F7 — S2 still-open: guardian-dog chore unreachable

- **Evidence:** `walk_guardian_dogs` is gated to `working_dog`
  (`src/farmbench/engine/species-husbandry.ts:51-57,78-85`), satisfied only by
  `guardian_dog`/`dog`, which are absent from
  `src/farmbench/catalog/data/animals/animals.json`. Probe:
  `buy_livestock {species:'dog'}` → `UNKNOWN_SPECIES`.
- **Fix:** add a buyable guardian-dog catalog row with a herd cap, or a
  `manage_predation action:'station_dog'` that creates the seam; add a fixed-seed test
  proving the chore mutates real state. Otherwise mark it `placeholder: true`.

### F8 — S2 still-open: grazing gates unreachable

- **Evidence:** `checkRotation`/`grazePaddock` (`src/farmbench/engine/grazing.ts:335,209`,
  rest `=21` at `:79`, residual `=8` at `:81`) have no caller in `src/**` and no tool
  is registered. `rotate_pasture` (`src/farmbench/tools/registry/housing.ts:362-369`)
  uses `restDays:0` and `parasiteLoad += 0.05`.
- **Fix:** register `check_rotation`/`graze_paddock` tools wired to the engine
  functions, add fallback keys, and have `rotate_pasture` call them.

### F9 — S2 still-open: inverted stocking-condition sign

- **Evidence:** `overstockingConditionPenalty` returns ≥ 0
  (`src/farmbench/engine/housing-grazing.ts:112`), but the night tick uses
  `+ grazingPenalty` (`src/farmbench/engine/livestock-tick.ts:784`), so overstocking
  improves `healthPct`; mortality is correctly increased (`livestock-tick.ts:681`).
- **Fix:** change to `- grazingPenalty` and move `sustainableAuHa = 2`
  (`livestock-tick.ts:507-508`) to a documented per-species parameter; add a test
  that higher stocking density never raises health.

### F10 — S2 still-open: feed/water reserve vs care ledger split

- **Evidence:** `feedLivestock`/`waterLivestock`
  (`src/farmbench/tools/livestock/registry-livestock.ts:214,751`) move inventory but
  never call `recordCareTask`; `husbandry_task feed`/`water`
  (`src/farmbench/tools/registry/animal-care.ts:249`) record care but add no feed.
  `careStatus` penalises care-ledger staleness (`src/farmbench/engine/care.ts:219-238`).
- **Fix:** have the reserve tools call `recordCareTask` on success, or have
  `husbandry_task` also move inventory; otherwise name the split in both tool
  descriptions and in `get_herd_status`.

### F11 — S3 still-open: thin orientation

- **Evidence:** `careStatus` reasons are still `feed|water|bedding|vet|inspection`
  (`src/farmbench/engine/care.ts:219-238`); `get_species_status` returns
  `speciesChoreAlerts(state).length` (`src/farmbench/tools/registry/species-husbandry.ts:79`);
  sheep alerts carry no `enablingTool` (`species-husbandry.ts:249-255`,
  `herd-work.ts:325-343`, `predation.ts:509-529`); the observation herd view is only
  `id, speciesId, head, feedReserveKg, healthPct, waterReserveL`
  (`src/farmbench/engine/observe.ts:511-524`). Opportunities now carry
  `id/tool/label/requires` (`observe.ts:841-850`) but no wool/lamb levers exist.
- **Fix:** extend `careStatus`/`careDutyCoverage` with sheep chores, return real due
  objects from `get_species_status`, append enabling tools to sheep alerts, and add
  condition/production fields plus wool/lamb levers.

### F12 — S3 still-open: routine-procedure gates and costs

- **Evidence:** owner skill defaults to 1 (`skill ?? 1`,
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1226`) so
  `SKILL_TOO_LOW` never fires; cost = `costCents * max(1, head)`
  (`src/farmbench/engine/routine-husbandry.ts:102`); no `allowedSpecies` gate. Probe:
  `tag_id` 11,400¢ and `hoof_trim` 26,600¢ on 20 head.
- **Fix:** expose owner skill, add `skill`/`operatorId` to fallback keys, add
  `allowedSpecies`, expose a `headCount` scope or publish a flat per-herd basis.

### F13 — S3 still-open: vaccine cold chain display-only

- **Evidence:** `vaccineEfficacy` (`src/farmbench/engine/herd-work.ts:303`) is
  consumed only by the tool's `status` action
  (`src/farmbench/tools/registry/herd-work.ts:109`); no vaccination/disease outcome
  uses it.
- **Fix:** pass `vaccineEfficacy(state)` into `vaccinateHerd` or the SEIR tick and
  test that an excursion changes a seeded outcome.

### F14 — S3 still-open: housing capacity at purchase

- **Evidence:** `buyLivestock` uses flat `HERD_CAPACITY_CAPS`
  (`src/farmbench/tools/livestock/registry-livestock-sales.ts:595,665,672`);
  `checkHousingCapacity` (`src/farmbench/engine/housing.ts:334`) is used only by
  housing tools (`tools/registry/housing.ts:240,358,452`).
- **Fix:** gate purchases on facility headroom with an `enablingTool`.

### F15 — S3 still-open: processor capacity and ewe age

- **Evidence:** `send_to_processing` (`src/farmbench/tools/registry/markets.ts`)
  does not check `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` /
  `processorDeliverySlots` (`src/farmbench/engine/livestock-processing.ts`);
  `BREEDING_WINDOWS.ewe.minAgeDays = 240`
  (`src/farmbench/engine/livestock-breeding.ts:39`) delays lambing for bought stock.
- **Fix:** enforce/report processor slots; accept `ageDays`/`adult` at purchase.

### F16 — S3 still-open: forage budget and duplicated constants

- **Evidence:** `forageCoverDays`/`forageAlerts`
  (`src/farmbench/engine/forage.ts:578-585,617-629`) are advisory; predator ids/caps
  are duplicated (`predation.ts:63-101` vs
  `src/farmbench/engine/state/invariants-livestock.ts:169-183`); `permit`/
  `conditionPct`/`lastHygieneDay` are write-only in the risk math.
- **Fix:** enforce or relabel the budget; import constants from one module; consume
  or remove write-only fields.

---

## NEW findings

### N1 — S3 still-open (NEW): withdrawal consequence undisclosed; dual cull paths differ

- **Evidence (seed 1):** after a `manage_herd_work drench` session, the sheep herd
  carried a treatment with ~52–54 ticks of withdrawal; subsequent `process_livestock`
  and `cull_livestock` both returned `WITHDRAWAL_BLOCKED`. `manage_herd_work drench`
  reports `drenchResistance` but not withdrawal ticks or gated products. Wool is not
  in `RESIDUE_TESTED_PRODUCTS` (`src/farmbench/engine/food-safety.ts:20`), so a
  drenched flock's wool still sells, while `lamb` reports `residueTested:true` in
  `sell_product`. Separately, the dedicated `cull_livestock` tool
  (`src/farmbench/tools/registry/animal-care.ts:560`) does not call
  `arrivalStandstill`, whereas `manage_livestock action:'sell'`
  (`src/farmbench/tools/livestock/registry-livestock.ts:1130`) does.
- **Impact:** not a logic bug or exploit (post-F3 both paths are price-safe and the
  withdrawal gate is correct), but an agent cannot plan drench timing or interpret a
  blocked meat sale from the tool surface.
- **Fix:** have `manage_herd_work drench` return withdrawal ticks and the list of
  residue-tested products it gates; expose `withdrawalTicksRemaining` in
  `get_herd_status`; route the dedicated `cull_livestock` through the same standstill
  gate as `manage_livestock action:'sell'`.

### N2 — S3 still-open (NEW): `manage_predation install` control id undocumented

- **Evidence:** `install` requires `controlId`
  (`src/farmbench/tools/registry/predation.ts:47-48`); a probe with
  `control:'guardian_dog'` returned `UNKNOWN_PRODUCT {controlId:''}` before
  `controlId:'guardian_dog'` succeeded (`PRED-CTRL-H-002-0`). The tool description
  does not enumerate valid ids or the `permit` rule for `trap` (the gate itself works:
  `install {controlId:'trap', permit:false}` → `PERMIT_REQUIRED`).
- **Fix:** list valid `controlId` values and permit requirements in the
  `manage_predation` description and add them to the fallback schema/help text.

---

## Cross-cutting current-state notes (verified, not sheep-specific bugs)

- `uniqueNoticeId` is applied across all year/day-keyed notice builders
  (`implementation-status.md` third pass); the sheep same-day input crash is gone.
- Owner-only night passes now run through
  `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, so predation, herd
  work, forage and other sheep-relevant seams advance on a solo farm
  (`lat.md/machinery-labor.md#Labor`).
- Fixed-cost/yield calibration remains an open, externally-sourced decision: the
  reference loses ~$50k/yr on all seeds with no profitability floor
  (`lat.md/validity-evidence.md#Baselines`). The file-length gate also still fails on
  six pre-existing oversized files (`implementation-status.md`). Neither is a sheep
  branch defect.
- `lat.md/agent-readiness.md#Small-ruminant sheep / lamb farmer` already reflects the
  FIXED items (uniqueNoticeId, shared shear stamp, weigh baseline, fallback schemas,
  process_livestock lots); this document re-verifies them from source.

## Reproduction harness (provider-free)

```ts
import { createRun } from './src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from './src/farmbench/runner/dispatcher.ts';
const run = await createRun({ seed: '1' });
const session = createSession(run);
const r = await invokeTool(session, 'buy_livestock', { species: 'sheep', head: 20, housing: 'range' });
// advance: three end_phase calls, then end_day() when session.reflectionPhase
```

Key verified calls: `buy_livestock`, `register_species_detail`, `perform_species_chore`,
`manage_herd_work schedule/weigh/drench`, `manage_herd_work hoof_trim` (dead end),
`manage_livestock tag_id/hoof_trim`, `shear_wool`, `husbandry_task shear`,
`manage_predation register/install/hygiene/status`, `manage_livestock collect product:'lamb'`,
`process_livestock`, `sell_product wool/lamb`, `cull_livestock`.
