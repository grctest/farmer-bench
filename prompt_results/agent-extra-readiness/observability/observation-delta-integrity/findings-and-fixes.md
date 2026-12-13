# Findings and fixes - observation-delta-integrity farmer

Evidence class for every finding: **source-verified** (file/symbol plus live
caller chain). No dispatcher probe was run in this batch.

---

## OD-01 - Medium - `mode:'delta'` is not expressible in the published `get_observation` schema

- Location: `src/farmbench/tools/registry/observe.ts:312-320` (tool has no
  `inputSchema`); `src/farmbench/tools/registry.ts:1075-1084` (exported schema
  becomes `{type:'object', additionalProperties:false}` with no properties);
  `src/farmbench/tools/input-schema-fallbacks.json` (`get_observation` key list
  has no `mode`).
- Live caller chain: provider tool list
  (`src/farmbench/providers/prompt.ts:1062-1082`) -> dispatcher
  `observationWithSessionContext` (`src/farmbench/runner/dispatcher-transcript.ts:66-100`)
  -> `observationModeFromArgs` (`:48-60`) -> `observationDelta` (`:97`).
- Why: the delta path exists and is dispatched, but a schema-driven provider
  cannot send the `mode` argument. Only the text protocol (permissive
  validation, `src/farmbench/runner/tool-validation.ts:304-309`) can reach it.
- Exact fix: add a hand-written `inputSchema` for `get_observation` with
  `mode: {type:'string', enum:['full','delta']}` (plus any other supported
  keys), and add `mode` to the fallback argument surface.
- Regressions: positive - a provider can call `{mode:'delta'}` and receives a
  delta; negative - the default `{}` call still returns the full view.

## OD-02 - Medium - Notice count delta cannot reconcile with the capped `changes.notices`

- Location: `src/farmbench/engine/observe.ts` - `noticeCount` (`:3683-3685`),
  `noticeCountDelta` (`:4076-4078`), `noticesDroppedDelta` (`:4082-4087`);
  `src/farmbench/engine/observe-views.ts` - `MAX_OBSERVED_NOTICES = 100`
  (`:31`), cap (`:4567-4576`), `noticeCount: allNotices.length` (`:5142-5143`);
  `src/farmbench/engine/observe-alerts.ts#recordChanges` (`:2619-2640`).
- Live caller chain: `buildObservation` -> `observationDelta` ->
  `get_observation({mode:'delta'})` (`dispatcher-transcript.ts:97`).
- Why: `noticeCount` is the full merged list length, while `changes.notices`
  compares only the capped 100-item slice. The bridge
  `noticesDroppedDelta` exists only when both observations define
  `noticesDropped`, and it is omitted at zero (`observe.ts:3685`). A notice
  added or removed beyond the cap changes `noticeCountDelta` with no id in
  `changes`, and cap rotation produces changes with a zero count delta.
- Exact fix: always publish `noticesDropped` (including 0) and either derive
  `noticeCountDelta` from `changes.notices` + `noticesDroppedDelta` or assert
  the identity `noticeCountDelta === added - removedIds + noticesDroppedDelta`
  before returning. Emit `noticesDropped` as a delta, not an absolute.
- Regressions: positive - the identity holds for every delta; negative - a day
  with no drops produces the same envelope as today.

## OD-03 - Medium - Delta is computed after fidelity projection, so view noise appears as changes

- Location: `src/farmbench/runner/dispatcher-transcript.ts:91-97`;
  `src/farmbench/runner/observability.ts:87-95` (the noise key includes the
  tick), `:98-150` (noisy value jitter), `:152-160` (missing-record draw).
- Live caller chain: `get_observation` -> `applyObservability` ->
  `LAST_PROJECTED_OBSERVATION` baseline -> `observationDelta`.
- Why: the baseline and the current view are both projected. Under `noisy`, the
  same record gets different values each tick (the key includes `tick`), so it
  is reported as `changed` with no state change. Under `missing`, the 20%
  draw is keyed by the tick-bearing `baseKey`, so a record can flip
  present/absent between two reads with no state change, producing phantom
  `added`/`removedIds`.
- Exact fix: keep the last **raw** observation for the delta baseline, diff raw,
  then apply the fidelity projection to the delta (or remove `tick` from the
  noise/missing keys so visibility is stable within a day).
- Regressions: positive - a delta on unchanged state under `noisy`/`missing`
  has no `changes`; negative - the full-fidelity delta is unchanged.

## OD-04 - Low - Finance delta is not cross-checked against postings and NAV availability is ambiguous

- Location: `src/farmbench/engine/observe.ts:4020-4044,4089`;
  `src/farmbench/runner/observability.ts:221-225`.
- Why: `financeDelta` is a correct subtraction, but an absent key means
  "unchanged", so "NAV unavailable on one side" is indistinguishable from "NAV
  unchanged". Under `delayed`, postings are emptied while finance is untouched,
  so a cash delta can appear with no posting evidence.
- Exact fix: emit `navAvailable: false` (or `navCents: null`) when either side
  lacks NAV, and when `changes.postings` is present reconcile its amounts to
  `financeDelta.cashCents`.
- Regressions: positive - a cash movement is either evidenced by a posting or
  explicitly flagged as unevidenced; negative - a NAV-available delta is
  unchanged.

## OD-05 - Low - Deep equality uses `JSON.stringify`, so key order can fabricate "changed" records

- Location: `src/farmbench/engine/observe-alerts.ts#recordChanges`
  (`:2626-2632`).
- Why: two records with identical values but different property insertion order
  serialize differently and are reported as `changed`.
- Exact fix: compare with `canonicalHash` or a sorted-key deep equal.
- Regressions: positive - reordered identical records are not reported;
  negative - a real value change is still reported.

## OD-06 - Info - The "no live caller" suspicion is disproven

- Location: `src/farmbench/runner/dispatcher-transcript.ts:7,97`;
  `src/farmbench/public/engine-core.ts:113`; `src/farmbench/public/engine.ts:652`.
- Why: `observationDelta` is imported and called by the dispatcher for
  `get_observation({mode:'delta'})`, and exported from the public barrels. It is
  not a test-only helper.
- Fix: none. Kept as evidence that the published helper is live.
