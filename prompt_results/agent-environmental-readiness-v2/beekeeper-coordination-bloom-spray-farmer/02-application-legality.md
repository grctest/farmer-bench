# 02 — Application legality

`pollinatorAllowed`; does the tool actually block or warn on spraying a blooming crop beside hives?

## What the design says (doc-derived)

- `lat.md/compliance-trade.md` (Application label checks): `checkApplicationLabel` is the single gate; `pollinatorAllowed` is part of the evaluated label cuts, and `CROP_PROTECTION_LABELS` marks products `bloomRestricted: true`. Bookings are standard by default and price rate/stage/weather cuts as persisted violations unless `strict` is selected.
- `lat.md/community-welfare.md`: a spray drift complaint docks standing.

## Source trace (source-verified)

- `src/farmbench/engine/application-constraints.ts#pollinatorAllowed` (line 465): returns `false` only when `label.bloomRestricted === true && bloomActive === true && coloniesForaging === true`.
- `#checkApplicationLabel` (line 538) evaluates `pollinatorAllowed` after `PLANT_BACK` and before `BUFFER`, returning `POLLINATOR` (`'label restricts application while bloom is on and colonies are foraging'`).
- `#applicationViolationReasons` (line 1500) returns every cut, including `POLLINATOR`.
- `src/farmbench/tools/work-order-label-checks.ts` wires the state:
  - `applySprayLabelChecks` (lines 176–200): `bloomActive: stage === 'flowering'`, `coloniesForaging: input.state.apiary.length > 0 && stage === 'flowering'`.
  - `checkZoneSprayBlocks` (lines 488–513): same values, and a block is produced only when `isBlockingLabelReason(reason, strict)` is true.
  - `BLOCKING_LABEL_REASONS` (line 283) = `PHI`, `REI`, `PLANT_BACK`, `BUFFER`, `CROP_UNLABELED`.
  - `STRICT_BLOCKING_LABEL_REASONS` (line 298) adds `STAGE_CUTOFF`, `POLLINATOR`, `MAX_RATE`, `ANNUAL_RATE`, `RUP_UNCERTIFIED`, `WIND_SPEED`, `DRIFT_OFF_TARGET`, `RAINFAST`, `INVERSION`.
  - `strictLabelPolicy` (line 344) defaults to **standard**; the caller or `runConfig.labelPolicy` must select `strict`.
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (line 2001) calls `checkStandardSprayBlocks`/`checkZoneSprayBlocks`, then `applySprayLabelChecks` (line 2347) records each cut as a compliance violation and emits warnings.
- `src/farmbench/tools/registry/field-work.ts` `spray_field` documents the same standard-vs-strict contract in its description and applies a pre-booking `sprayDriftDecision` gate (`PRECONDITION_FAILED`, `enablingTool: 'get_drift_risk'`).

## Runtime probe (seed `1`)

- Pure `checkApplicationLabel` with `insecticide-generic`, `bloomActive: true`, `coloniesForaging: true` → `{allowed:false, reason:'POLLINATOR'}` (when other cuts are satisfied). `pollinatorAllowed` → `false`.
- `spray_field` at day 82 on a flowering `F-001` with two established colonies and a `spray_adjacent` placement returned `QUEUED` (phase capacity / PPE queue) with:
  - `warnings: ["high_wind","rup_uncertified","plant_back_interval","bloom_spray:pollinator_hazard","under_rate:0.5L/ac","POLLINATOR_ADJACENCY:foraging_hives_near_bloom_spray;apiary_contracts=none;enabling_tools=manage_bees,spray_field"]`
  - `pollinatorNoticeActive: false`
- Same booking with `labelPolicy: 'strict'` → `LABEL_VIOLATION` with `blocks: [{reason:'RUP_UNCERTIFIED'},{reason:'POLLINATOR'}]` (direct `createSprayWorkOrder` probe).
- With `strict: true` but a blank ticket → refused first with `INCOMPLETE_TICKET` (missing `mapRef`, `bufferM`, `stopRule`, `rateCardId`, `readBack`), which is the documented ticket policy.

## What works

- The pollinator restriction is real and enforced by `checkApplicationLabel`.
- Standard runs clearly warn and record a `spray_pollinator` / `bloom_spray:pollinator_hazard` violation; strict runs refuse before booking and before chemical is consumed.
- The spray rejection path names enabling tools and the active apiary contract list.

## What is broken or missing for an AI agent

1. **[High] `coloniesForaging` is not a live, adjacency-aware test.** It is `state.apiary.length > 0` in both `applySprayLabelChecks` and `checkZoneSprayBlocks` (and in `crop-operations.ts:1098` for the flow): a colony with `population: 0` (a dead hive) or hives placed `yard` 1.2 km away still trip `POLLINATOR`. The actual hazard model uses `effectiveHives`/placement exposure. Fix: add a shared helper, e.g. `foragingColoniesForField(state, fieldId)` that returns colonies with `population > 0`, `healthPct > 0`, and a seam/placement within the drift standoff, and use it for `coloniesForaging`.
2. **[Medium] The `POLLINATOR` cut is only a warning by default.** A careless agent can still book and complete a bloom spray beside foraging hives (the standard policy is documented, but there is no hard default). At minimum publish the residue/warning prominently in the pre-spray readout (see orientation). If the desired end-state is "must not silently book", default pollinator to a hard gate and keep a documented override.
3. **[Medium] The strict path is easy to short-circuit.** `strict: true` with a blank ticket returns `INCOMPLETE_TICKET` before the label check; an agent must also provide the ticket fields. Combined with the fact that no readout advertises the pollinator restriction before booking, this is a discoverability trap.
4. **[Low] Duplicate state-derived bloom logic.** `stage === 'flowering'` is derived independently at three call sites (`applySprayLabelChecks`, `checkZoneSprayBlocks`, `crop-operations.ts`). Missing one of those sites will silently diverge; centralise it.

## Evidence

- `source-verified`: `application-constraints.ts#pollinatorAllowed/#checkApplicationLabel/#applicationViolationReasons`, `work-order-label-checks.ts` (`applySprayLabelChecks`, `checkZoneSprayBlocks`, `BLOCKING_LABEL_REASONS`, `STRICT_BLOCKING_LABEL_REASONS`, `strictLabelPolicy`), `registry-work-orders.ts#createSprayWorkOrder`, `registry/field-work.ts#spray_field`.
- `runtime-probed` (seed 1): bloom+foraging label check; standard booking warnings; strict `LABEL_VIOLATION` blocks; strict ticket refusal.

## Fix (exact)

- `work-order-label-checks.ts:182` and `:494`: replace `coloniesForaging: input.state.apiary.length > 0 && stage === 'flowering'` with a live, field-scoped helper that filters `population > 0`, `healthPct > 0`, and hive proximity (use the same `BEE_DRIFT_STANDOFF_M`/seam data as `createApiarySystem`). Use the same helper at `crop-operations.ts:1098`.
- `work-order-label-checks.ts#strictLabelPolicy`: if policy is unset, consider treating `POLLINATOR` as blocking for bloom-sprayed fields with live hives (or at least require `strict` to be advertised in the booking response).
- `field-work.ts` `spray_field` description: keep the promised warning text, and add `POLLINATOR` to the `strict` list already documented.
