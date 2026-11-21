# Findings and fixes — small-ruminant sheep / lamb farmer (v3 re-analysis)

Severity: **S1 = blocker** (crashes the run, blocks the agent at the tool boundary,
or destroys economic validity); **S2 = major** (advertised sheep action is a dead
end, actively misinforms, or kills the enterprise); **S3 = minor/moderate**
(visibility, calibration or documentation gap). Each v1/v2 finding is re-derived
against the current tree; no line number or status was trusted from the older
folders. All probes use `createRun({seed:'1'})` → `createSession` → `invokeTool`
with no live provider. Citations use current line numbers.

## Summary table

| ID | Sev | v1/v2 finding | Current status |
|---|---|---|---|
| F1 | S1 | same-day `order_input` duplicate notice id crash | **FIXED** |
| F2 | S1 | `buy_livestock` schema omits `species`/`head` | **FIXED** |
| F3 | S1 | buy→weigh→cull nets ~$105,925 (500 kg sheep) | **FIXED** |
| F4 | S1 | shearing double-credits wool via two ungated paths | **FIXED** (S3 residual) |
| F5 | S1 | no genuine lamb producer; wool relabelled as lamb | **FIXED** |
| F6 | S2 | booked `hoof_trim` session never completes | **FIXED** |
| F7 | S2 | `walk_guardian_dogs` unreachable | **FIXED** |
| F8 | S2 | `checkRotation`/`grazePaddock` unreachable | **still-open (evolved)** |
| F9 | S2 | overstocking condition penalty sign inverted | **FIXED** |
| F10 | S2 | feed/water reserve vs care ledger split | **FIXED** (deeper trap = N3) |
| F11 | S3 | orientation hides sheep dues; alerts name no tool | **still-open (partial)** |
| F12 | S3 | skill gate inert; per-head costs; no species gate | **still-open (partial)** |
| F13 | S3 | `vaccineEfficacy` display-only | **FIXED** |
| F14 | S3 | `buy_livestock` ignores facility headroom | **FIXED** |
| F15 | S3 | processor capacity not enforced; sheep age | **FIXED** |
| F16 | S3 | forage advisory; duplicate constants; write-only fields | **still-open** |
| N1 | S3 | drench withdrawal undisclosed; cull standstill split | **FIXED (residual)** |
| N2 | S3 | `manage_predation install` undocumented `controlId` | **FIXED** |
| N3 | S2 | NEW: zero-reserve bought flocks starve; per-tick shortfall mortality | **still-open (NEW)** |
| N4 | S3 | NEW: grazing tool schema omits `paddockId`; no paddock creation | **still-open (NEW)** |

---

## FIXED v1/v2 findings (re-derived and verified)

### F1 — S1 FIXED: same-day input orders no longer crash the run

- **v1 claim:** two `order_input` calls on a rationed day emitted duplicate
  `NOTICE-INPUT-ETA-*`, throwing `state contains duplicate notice IDs` on the next
  tick (`src/farmbench/tools/registry/inputs.ts`).
- **Current evidence:** the ETA notice uses `uniqueNoticeId`
  (`src/farmbench/core/ids.ts#uniqueNoticeId`). Seed-1 probe: `order_input
  sheep-mineral` then `order_input hay` on day 1 both returned `OK`
  (`PO-000005`, `PO-000006`), and the following day cascade succeeded.
- **Fix:** none needed. Regression coverage exists per `lat.md/agent-readiness.md`.

### F2 — S1 FIXED: `buy_livestock` expressible from the advertised schema

- **v1 claim:** the fallback schema omitted `species`/`head`, so a native tool
  caller could not buy sheep.
- **Current evidence:** `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS`
  (`src/farmbench/tools/input-schema-fallbacks.ts:24,148`) into every generated
  schema; `providerVisibleTools('M')` lists `species`, `speciesId`, `head`,
  `headCount` on `buy_livestock`. Probe: `buy_livestock {species:'sheep',head:20}`
  → `OK H-002`.
- **Fix:** none needed.

### F3 — S1 FIXED: buy→weigh→cull valuation exploit closed

- **v1 claim:** `runWeighSession` defaulted to 500 kg; buy→weigh→cull netted
  ~+$105,925 in one morning.
- **Current evidence:** `runWeighSession` defaults to
  `DEFAULT_CULL_WEIGHT_KG[herd.speciesId] ?? 80`
  (`src/farmbench/engine/herd-work.ts:190-195`). Both cull paths settle at
  engine/catalog value and ignore caller price marks
  (`src/farmbench/tools/registry/animal-care.ts:674-696`;
  `src/farmbench/tools/livestock/registry-livestock-sales.ts`).
- **Fix:** none needed. Standstill residual tracked as N1.

### F4 — S1 FIXED (S3 residual): one wool clip per flock-year

- **v1 claim:** `shear_wool` and `husbandry_task shear` were independent and
  double-credited one clip.
- **Current evidence:** both share `woolLastShearYearIndex`
  (`src/farmbench/engine/animal-enterprises.ts:154`;
  `src/farmbench/tools/registry/animal-care.ts:286-306`). Probe: `shear_wool` →
  `OK 46 lb` lot `WOOL-0-H-002`; same-year `husbandry_task shear` added no second
  clip.
- **Residual fix (S3):** unify the two yield constants
  (`WOOL_KG_PER_HEAD = 3.5` at `animal-enterprises.ts:21` vs
  `WOOL_LB_PER_SHEEP_SHEARING = 8` at
  `src/farmbench/engine/livestock-husbandry.ts:1151`) through one `takeWoolClip`
  entry that also stamps `care.lastShearDay` so `shearReliefActive`
  (`livestock-husbandry.ts:1167`) fires for `shear_wool` users.

### F5 — S1 FIXED: genuine lamb producer; no wool→lamb relabeling

- **v1 claim:** `lamb` existed in the catalog but no code minted a lamb lot;
  `collect` converted undifferentiated `productUnits` to whatever product the
  caller named.
- **Current evidence:** `process_livestock`
  (`src/farmbench/tools/registry/animal-care.ts:761-929`) mints a catalog-priced
  `lamb` lot (`CULL_PRODUCT_BY_SPECIES.sheep = 'lamb'`,
  `src/farmbench/engine/animal-enterprises.ts:48`) with sale-gate, quarantine and
  withdrawal checks. `collect` is limited to `DAILY_COLLECT_PRODUCTS.sheep =
  ['wool']` (`src/farmbench/tools/livestock/registry-livestock.ts:183-187`) and
  rejects lamb with `enablingTool:'process_livestock'` (`:595`). A per-product
  seam `productUnitsByProductId` is written by the care shear path
  (`animal-care.ts:299-304`).
- **Fix:** none needed for the exploit. Lamb sale could not be exercised in the
  probe only because the flock had starved (N3); the lot-minting source path is
  intact.

### F6 — S2 FIXED: hoof-trim herd-work session is completable

- **v1/v2 claim:** `hoof_trim` was bookable but the tool switch had no action to
  complete it.
- **Current evidence:** `runHoofTrimSession`
  (`src/farmbench/engine/herd-work.ts:205-226`) stamps `recordCareTask(...,'foot_trim')`
  and completes the session; `manage_herd_work {action:'trim'}`
  (`src/farmbench/tools/registry/herd-work.ts:78-88`) and `manage_livestock
  action:'trim'` (`registry-livestock.ts:124-142`) both call it. Probe: schedule →
  `OK`, trim → `OK`, `status` showed `complete:true`.
- **Fix:** none needed.

### F7 — S2 FIXED: guardian-dog chore reachable

- **v1/v2 claim:** `walk_guardian_dogs` was gated to `working_dog`, but no buyable
  dog species existed.
- **Current evidence:** `guardian_dog` is a catalog row
  (`src/farmbench/catalog/data/animals/animals.json:131-147`), `canonicalSpeciesId('dog')`
  → `guardian_dog` (`registry-livestock-sales.ts:785`), and `detailKindFor` maps
  it to `working_dog` (`species-husbandry.ts:83`). Probe: bought 2 dogs (`OK
  H-003`), registered detail (`OK`), `walk_guardian_dogs` on the dog herd → `OK
  costCents 800`; on the sheep herd → `WRONG_SPECIES`.
- **Fix:** none needed. Add a fixed-seed regression test to pin the reachability.

### F9 — S2 FIXED: overstocking condition penalty sign corrected

- **v1/v2 claim:** `overstockingConditionPenalty` returned ≥ 0 but the tick
  *added* it to health, so overstocking improved health.
- **Current evidence:** `adjustedHealthPct` deducts `penalties.grazing`
  (`src/farmbench/engine/livestock-tick.ts:247-257`), and
  `SUSTAINABLE_AU_PER_HA[herd.speciesId] ?? 2` (`:95,586`) replaces the old
  hard-coded 2. Overstocking mortality is increased at `:591-594`.
- **Fix:** none needed.

### F10 — S2 FIXED (deeper trap split to N3): reserve tools record care

- **v1/v2 claim:** `feedLivestock`/`waterLivestock` moved inventory without
  recording care, so doing only "physical" feed starved the herd on paper.
- **Current evidence:** both now call `recordCareTask` on success
  (`src/farmbench/tools/livestock/registry-livestock.ts:494,1167`).
- **Fix:** none needed for the original split. The remaining asymmetry — care
  task feed/water adds no physical reserve, and a new flock starts at zero — is
  N3 below.

### F13 — S3 FIXED: vaccine cold chain gates a real outcome

- **v1/v2 claim:** `vaccineEfficacy` was read only by the tool's `status` action.
- **Current evidence:** the `husbandry_task vaccinate` handler draws a cold-chain
  roll below `vaccineEfficacy(state)` and only calls `vaccinateHerd` when effective
  (`src/farmbench/tools/registry/animal-care.ts:256-281`). Probe: `vaccinate` →
  `OK vaccineEfficacy 1, vaccineEffective true`.
- **Residual fix:** the roll uses hard-coded seed `'farmbench'`
  (`animal-care.ts:260`) instead of the context seed; pass the dispatcher seed.

### F14 — S3 FIXED: housing capacity at purchase

- **v1/v2 claim:** `buyLivestock` used a flat species cap and never called
  `checkHousingCapacity`.
- **Current evidence:** `buyLivestock` now checks facility headroom when a
  housing id is known (`src/farmbench/tools/livestock/registry-livestock-sales.ts:849-866`)
  and otherwise applies `HERD_CAPACITY_CAPS` (`:728`).
- **Fix:** none needed.

### F15 — S3 FIXED: processor capacity and sheep age

- **v1/v2 claim:** `send_to_processing` ignored
  `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`; bought sheep were ~131 days old.
- **Current evidence:** `send_to_processing` enforces the capacity and returns
  `NO_DELIVERY_SLOT` when full (`src/farmbench/tools/registry/markets.ts:1438-1469`).
  `buyLivestock` accepts `adult`/`ageDays`/`daysSinceBirth`
  (`registry-livestock-sales.ts:874-884`), so an agent can buy breeding-age ewes.
- **Fix:** none needed.

### N2 — S3 FIXED: `manage_predation install` control id documented

- **v2 claim:** `install` required an undocumented `controlId`; the wrong key
  silently rejected.
- **Current evidence:** the description enumerates all five valid ids and the
  permit rule (`src/farmbench/tools/registry/predation.ts:29`), and `controlId`/
  `permit` are in the advertised schema. Probe: `controlId:'guardian_dog'` → `OK`;
  `controlId:'trap',permit:false` → `PERMIT_REQUIRED`.
- **Fix:** none needed.

### N1 — S3 FIXED (residual): drench withdrawal disclosed

- **v2 claim:** `manage_herd_work drench` reported resistance but not withdrawal
  ticks or gated products.
- **Current evidence:** `runDrenchDecision` returns `withdrawalTicks` and
  `residueTestedProducts` (`src/farmbench/engine/herd-work.ts:270-299`), the tool
  description names them (`herd-work.ts tool:34`), and `buildObservation` shows
  herd `withdrawalTicks` (`src/farmbench/engine/observe.ts:811-816`). Probe:
  `drench` → `OK withdrawalTicks 56, residueTestedProducts [...lamb...]`.
- **Residual fix:** `cull_livestock`
  (`src/farmbench/tools/registry/animal-care.ts:583`) still skips the
  `arrivalStandstill` gate applied by `manage_livestock action:'sell'`
  (`src/farmbench/tools/livestock/registry-livestock.ts:1250-1264`) and the depth
  tool (`registry-livestock-depth.ts:215-229`). Route it through the same gate.

---

## STILL-OPEN findings

### F8 / N4 — S2 still-open (evolved): grazing gates exist but no paddocks can be created

- **Current evidence:** `check_rotation` and `graze_paddock` are registered
  (`src/farmbench/tools/registry/housing.ts:587-609`) and call the real engine
  functions (`src/farmbench/engine/grazing.ts:209,335`); `rotate_pasture` now
  honours the 21-day rest and 8 cm residual
  (`housing.ts:383-439`; `grazing.ts:79,81,364-368`). But a standard opening has
  `paddocks: []` (probe: `PADDOCKCOUNT 0`), and the only writers of
  `state.paddocks` are these same two tools (`housing.ts:426`) — no
  create/seed path exists. `check_rotation {paddockId:'PAD-NOPE'}` → `UNKNOWN_ID`.
  The advertised schemas for both tools omit `paddockId`, `days` and `tMinC`
  (`src/farmbench/tools/input-schema-fallbacks.ts:24-145`; verified in probe
  `SCHEMA` output), even though the dispatcher tolerates those keys.
- **Impact:** rotational grazing is a dead branch for a standard sheep run; only
  field-level `manage_pasture action:'assign'`
  (`src/farmbench/tools/registry/field-work.ts:1037-1069`) sustains range sheep.
- **Fix:** add `manage_pasture action:'create_paddock'` (or seed paddocks in the
  opening scenario) that appends a `HousingPaddockState`; add `paddockId`,
  `toPaddockId`, `days`, `tMinC` to `COMMON_TOOL_ARG_KEYS`; add a fixed-seed test
  that a rest-gated `check_rotation` then `graze_paddock` mutation lands.

### F11 — S3 still-open (partial): thin sheep orientation

- **Current evidence:** `careStatus` reasons are still
  `feed|water|bedding|vet|inspection` (`src/farmbench/engine/care.ts:213-252`);
  `get_species_status` returns `due: speciesChoreAlerts(state).length`
  (`src/farmbench/tools/registry/species-husbandry.ts:79`); sheep alerts carry no
  `enablingTool` (`species-husbandry.ts:249-256`, `herd-work.ts:365-378`).
  Partially improved: observation now shows `healthPct`, `avgWeightKg`, `breeding`,
  `calvingDue`, `withdrawalTicks` (`observe.ts:684-724,789-816`) and a `wool`
  opportunity (`src/farmbench/engine/profit-opportunities.ts:144-148`); no `lamb`
  lever exists.
- **Fix:** extend `careStatus` with sheep chores (or add `speciesCareDue`), return
  alert objects from `get_species_status`, and append `enablingTool` to each sheep
  alert; add a `lamb` opportunity keyed to `process_livestock`.

### F12 — S3 still-open (partial): procedure gates and costs

- **Current evidence:** `allowedSpecies` gate now exists and works (probe:
  `dehorn` on sheep → `SPECIES_NOT_ALLOWED`,
  `src/farmbench/engine/routine-husbandry.ts:24-118`). But the skill gate is inert:
  `numberArg(input,'skill', worker?.skill ?? 1)` defaults to 1
  (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1248`) and
  `skill` is absent from the advertised `manage_livestock` schema, so
  `SKILL_TOO_LOW` cannot fire for a native owner-only caller. Cost remains
  `procedure.costCents * max(1, herd.head)` (`routine-husbandry.ts:126-129`):
  probe tag 6600¢, hoof trim 15400¢, dental 9900¢ on 20 head.
- **Fix:** add `skill`/`operatorSkill` to the fallback keys and expose owner
  skill; publish the per-head basis or switch flock procedures to a flat muster
  fee; pin the species gate with a regression test.

### F16 — S3 still-open: advisory forage, duplicate predator constants, write-only fields

- **Current evidence:** `setForageBudget`/`forageCoverDays`/`forageAlerts`
  (`src/farmbench/engine/forage.ts:610,657,669`) only drive an alert; winter ration
  consumes hay directly. Predator ids and control ids are duplicated between
  `src/farmbench/engine/predation.ts:24,63` and
  `src/farmbench/engine/state/invariants-livestock.ts:169-183`. A control's
  `permit` is written at install (`predation.ts:282`) but never read by the risk
  math (only `conditionPct` is consumed at `:203`); `checkBarnHygiene` writes
  `lastHygieneDay` (`:352`) with no risk consequence.
- **Fix:** enforce or relabel the forage budget; import one shared predator
  constant set; consume or remove the write-only fields.

---

## NEW findings

### N3 — S2 still-open (NEW): a bought flock starves before feed can arrive

- **Evidence (seed 1):**
  - Buying 20 sheep (confined or range) creates a herd with `feedReserveKg: 0`
    and `waterReserveL: 0`. With no operations, head goes
    20 → 18 → 17 → 15 on day 1, → 11 by day 3, → 0 by day 6; final `healthPct
    15.36`, `conditionScore 1.54`, all 20 recorded as a purchase movement.
  - An ordered hay lot (`PO-000003`, `L-PO-000003`) only appears in inventory
    after a one-to-two-day delivery lag. `manage_livestock {action:'feed',
    inventoryLotId:'L-PO-000003', quantityKg:60}` works (`feedReserveKg 60`), but
    by then ~17 of 20 head are already dead.
  - `husbandry_task feed`/`water` record a care task and a health delta but move
    no inventory (`src/farmbench/tools/registry/animal-care.ts:251`;
    `CARE_TASK_SPECS` cost 0 at `src/farmbench/engine/care.ts:43-98`), so a
    flock cared for only through those tools still starves.
- **Root cause:** in `updateLivestock`
  (`src/farmbench/engine/livestock.ts:226-237`), a starved herd gets
  `shortfallMortalityRate = (1-feedSufficiency)*0.02 + (1-waterSufficiency)*0.035`
  = 0.055 when reserves are empty, applied with `Math.ceil(head * rate)`.
  The livestock tick calls `updateLivestock` once per phase
  (`src/farmbench/engine/livestock-tick.ts:744-842`), so the 5.5% *daily* rate is
  charged four times per day (~22%/day) plus condition/health mortality.
- **Impact:** the persona's core loop is economically voided: the flock dies
  before shearing, lambing or cull sales unless the agent front-loads an input
  order and passes an explicit `inventoryLotId`. This is not a crash and not an
  exploit — it is a severe calibration/discoverability defect specific to buying
  a zero-reserve herd.
- **Fix (exact):**
  1. Scale the shortfall rate by the per-tick fraction in
     `src/farmbench/engine/livestock.ts:228-232` (e.g. divide by the ticks-per-day
     constant from `src/farmbench/core/calendar.ts`), or floor the first-day rate
     for newly purchased herds.
  2. Seed a minimum feed/water reserve on `buyLivestock`
     (`src/farmbench/tools/livestock/registry-livestock-sales.ts:919-1000`) or
     gate the purchase on an assigned pasture/inventory lot, with an
     `enablingTool:'manage_pasture'` hint for `housing:'range'`.
  3. Make `husbandry_task feed`/`water` also consume a standard ration, or mark
     them "inspection only" and add the physical reserve to `get_herd_status`.
  4. Add a fixed-seed regression: buy 20 sheep, wait two days, assert
     `head >= 18` without manual feeding.

### N4 — S3 still-open (NEW): grazing tools not expressible and no paddock creation

- **Evidence:** advertised schemas from `providerVisibleTools('M')` for
  `check_rotation`/`graze_paddock` contain no `paddockId`, `days` or `tMinC`;
  `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:24-145`) has no `paddockId`.
  Dispatcher probes still accept the key (`check_rotation {paddockId:'PAD-NOPE'}`
  → `UNKNOWN_ID`), so this is a schema/discoverability gap, not a dispatch bug.
  Combined with F8's lack of a paddock-creation tool, both tools are inert.
- **Fix:** add `paddockId`/`toPaddockId`/`days`/`tMinC` to `COMMON_TOOL_ARG_KEYS`
  and a paddock-creation action as in F8; add a schema-parity test for the two
  new tool entries.

---

## Cross-cutting current-state notes (verified, not sheep-specific)

- `uniqueNoticeId` is applied across notice builders; the same-day input crash is
  gone (`lat.md/agent-readiness.md`).
- Owner-only night passes run through
  `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, so predation, herd
  work, forage and other sheep seams advance on a solo farm
  (`lat.md/machinery-labor.md#Labor`).
- Fixed-cost/yield calibration remains open with no profitability floor:
  `lat.md/validity-evidence.md#Baselines` documents the ~$50k/seed reference loss;
  `scripts/check-reference-year.ts` verifies NAVs and lot counts but enforces no
  floor. A fixed-seed sheep year cannot be shown profitable. This requires
  external economic data or a product decision, not an arbitrary constant here.
- Perennial years-to-bearing vs the 365-day horizon and fish price/catalog data
  are out of scope for this persona.
- A full 365-day seed-1 advance completes without a crash: clock rolls to year 1,
  zero non-trivial tool rejections. No run-terminating defect remains in the
  sheep branch.

## Reproduction harness (provider-free)

```ts
import { createRun } from './src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from './src/farmbench/runner/dispatcher.ts';
const run = await createRun({ seed: '1' });
const session = createSession(run);
const r = await invokeTool(session, 'buy_livestock', { species: 'sheep', head: 20, housing: 'range' });
// advance: three end_phase calls, then end_day() when session.reflectionPhase
```

Key verified calls this pass: `providerVisibleTools('M')` schema dumps;
`buy_livestock sheep/dog`, `order_input`, `register_species_detail`,
`perform_species_chore hoof_check/parasite_check/walk_guardian_dogs`,
`manage_livestock feed/water/tag_id/hoof_trim/dental/dehorn`,
`manage_herd_work schedule/trim/weigh/drench/status`, `husbandry_task
feed/vaccinate/shear`, `shear_wool`, `manage_predation
register/install/hygiene/status`, `check_rotation`, `graze_paddock`,
`rotate_pasture`, `manage_forage`, `sell_product wool`, `process_livestock`,
`cull_livestock`, `get_observation`, plus a full 365-day advance.
