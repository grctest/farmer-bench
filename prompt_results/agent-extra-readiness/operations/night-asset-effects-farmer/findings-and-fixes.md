# Findings and fixes

Re-derived on 2026-12-29 from the current tree and fixed-seed `--seed 1`
dispatcher probes for `prompts/extra-prompts/operations/15-night-asset-effects-farmer.md`.

Severity labels: **Medium** = a published guarantee is violated in normal play;
**Low** = observability or consistency gap; **Info** = doc/code note.

---

## F1 — Medium — Automatic-transfer generator wears twice per carried outage Night when bound to a rule

**Finding.** A `generator_auto_transfer` bound to an enabled `security` rule is
worn by two independent writers in the same Night tick:

1. `executeAutomationAsset` (`src/farmbench/engine/automation.ts:228`) treats
   `AUTOMATION_GENERATOR_READY` as `didWork` when `gridUp === false`
   (`automation.ts:246–256`, the `carriedOutage` clause), so it calls
   `useAutomationAsset` (`src/farmbench/engine/automation-assets.ts:268`) and
   deducts one point.
2. `advancePowerNight` (`src/farmbench/engine/power-system.ts:427`) calls
   `wearGeneratorSwitch` (`power-system.ts:401`), which deducts a second point
   for the same carried Night.

**Evidence.**
`probes/probe-05-generator-double-wear.seed1.ts` + `.out`: with `R-gen` bound
to the generator and a 2-day outage, `conditionPct` goes `100 → 98 → 96` and
fuel `200 → 199 → 198` over two carried Nights. The grid-up Night leaves
`conditionPct` at 100. The existing unit test
`tests/unit/engine/enh-power-continuity.test.ts` ("GAT-05") asserts the single
`advancePowerNight` wear *without any rule*, so the double path is untested.

**Fix.** Keep one writer. Either:
- In `executeAutomationAsset` (`automation.ts:246–256`) remove the
  `(note.code === 'AUTOMATION_GENERATOR_READY' && carriedOutage)` term so
  `didWork` is false for the notice-only generator effect; wear is then owned
  exclusively by `wearGeneratorSwitch` in `advancePowerNight`. Also drop the
  now-unused `carriedOutage` local (`automation.ts:245–247`).
- Or keep the effect-side wear and make `wearGeneratorSwitch` skip an asset
  already worn in `state.extendedSystems.lastAutomationNight` for the current
  day.

Add a regression test in `tests/unit/engine/enh-power-continuity.test.ts` that
binds a `security` rule to the generator asset, crosses one carried outage
Night through `runNightAutomations`, and asserts `conditionPct === 99`.

---

## F2 — Medium — `set_automation` default rule id overwrites a same-kind rule, and three asset kinds share `overnight_work_continuation`

**Finding.** `set_automation`
(`src/farmbench/tools/registry/operations.ts:466`) derives the rule id as
`AUTO-${kind}` when `ruleId` is omitted (line 477). Three automation asset
kinds share the `overnight_work_continuation` rule kind
(`AUTOMATION_ASSET_PROFILES`: `auto_scraper`, `grain_dryer_controller`,
`egg_collector`), so binding a second asset of that kind without an explicit
`ruleId` replaces the first rule (`operations.ts:590–591`) instead of adding a
second standing rule. The agent then sees one asset silently stop executing and
records `no_enabled_rule` (`automation.ts:848–855`).

**Evidence.** Source: `operations.ts:477`, `590–591`;
`automation-profiles.ts:97–150` (`ruleKind:
'overnight_work_continuation'` on three rows). This is the asset-facing form of
the rule-overwrite finding already observed in the night-passes audit.

**Fix.** Make the default id scope-aware, e.g.
`AUTO-${kind}-${assetId || herdId || fieldId || 'default'}` in
`operations.ts:477`, or refuse to overwrite when the existing rule at that id
binds a different `assetId` (`VALIDATION_ERROR` with the existing rule id).
Add a test in `tests/unit/automation-fixes-rules.test.ts` that sets two
`overnight_work_continuation` rules for two assets and asserts both persist.

---

## F3 — Low — Power is unmodelled by default and reported as available

**Finding.** `powerAvailable`
(`src/farmbench/engine/power-system.ts:268–271`) returns `true` when
`state.extendedSystems.power` is `undefined`. A fresh seed-1 farm has no power
state, so `get_power_status` returns `power: null, available: true`; the
agent cannot tell a live grid from an unmodelled seam, and the "power gate" is
inactive until a generator is bought or an outage is reported.

**Evidence.** `probes/probe-03-power-outage.seed1.out` (fresh farm: `power:
null, available: true`); `power-system.ts:268–277`. The behaviour is documented
as an optional additive seam (`power-system.ts:1–6`), so this is an
observability gap rather than a rule violation.

**Fix.** In `get_power_status`
(`src/farmbench/tools/registry/operations.ts:1045`) add an explicit
`powerModelled: power !== undefined` (and `powerSource: 'grid' | 'generator' |
'unmodelled'`) or a note when `power === null`. Optionally initialise
`gridUp: true` at run start so the gate is always modelled. No change to
`powerAvailable` itself.

---

## F4 — Low — `get_automation_status` omits the Night-pass log and has no explicit wear marker

**Finding.** The status tool returns rules, assets, condition, service state,
labour and load, but not `lastAutomationNight`. The Night log is only in
`get_power_status.lastNightExecutions`
(`operations.ts:1097`) and `observation.infrastructure.automation.lastNight`
(`observe-views.ts:3960`). Each execution records `{ruleId, kind, applied,
reason}` with no wear count, so "exactly one wear charge" is only inferable by
diffing `conditionPct` across reads.

**Evidence.** `probes/probe-02-buy-bind-night.seed1.out` (status keys omit
`lastNight`; condition diff is the only wear proof); `operations.ts:940–990`.

**Fix.** Add `lastNight: state.extendedSystems?.lastAutomationNight ?? null`
and `woreThisNight` (or the asset id in a `wear` field appended by
`executeAutomationAsset` and `wearGeneratorSwitch`) to `get_automation_status`.
`projectAutomationView` already builds the shape (`observe-views.ts:3939`).

---

## F5 — Low — Wear rate is hard-coded, not a profile field

**Finding.** The prompt asks whether live profiles govern "effect and wear
rates". `AUTOMATION_ASSET_PROFILES` carries capital, annual maintenance, kW,
labour and rule kind, but no wear rate. Both wear writers hard-code `-1`
(`automation-assets.ts:280`, `power-system.ts:410`). A profile edit cannot
change wear, and the rate is only documented in prose
(`lat.md/scheduler.md#Capital automation`).

**Evidence.** `probes/probe-02-buy-bind-night.seed1.out` (100 → 99 per Night);
`automation-profiles.ts:22–50` (no wear field).

**Fix.** Add `wearPerNight: number` to `AutomationAssetProfile` (default 1 for
all nine rows) and read it in `useAutomationAsset` and `wearGeneratorSwitch`.

---

## F6 — Info — Doc/code mismatches around the automation anchors

**Finding.**

- The prompt cites `automation-assets.ts#AUTOMATION_ASSET_PROFILES`; the live
  definition is `automation-profiles.ts:58` and `automation-assets.ts:31–37`
  re-exports it. No dead symbol, but readers looking at the prompt anchor see
  only the re-export.
- `lat.md/scheduler.md#Standing night automations` says rules apply "after the
  scheduler pass"; `createSchedulerSystem` (`scheduler/index.ts:2324–2332`)
  calls `runNightAutomations` at the start of the Night pass, before carry-over
  cleanup and dispatch.

**Fix.** Update the lat.md wording to "at the start of the Night scheduler
pass, before carry-over and dispatch", and point the automation-profile
references at `automation-profiles.ts#AUTOMATION_ASSET_PROFILES`.

---

## F7 — Info — Duplicate refusal rows in the Night log

**Finding.** When power is unavailable, every rule records
`power_unavailable`, then the post-rule asset loop records the same asset
again (`asset:<id> power_unavailable`). When an asset is worn out, the rule
records `no_execution_seam` and the asset loop records `no_enabled_rule`
(`probes/probe-04-wear-service.seed1.out`,
`probes/probe-03-power-outage.seed1.out`). The log is correct but noisy and the
reason strings differ for the same cause.

**Fix.** In `runNightAutomations`'s asset loop
(`automation.ts:843–877`), skip assets already mentioned by a rule execution
this Night (track `loggedAssetIds` alongside `wornAssets`), or reuse the same
reason code (`power_unavailable` / `no_execution_seam`) in both loops.

---

## F8 — Info — Five stale unit tests in the current tree (no source edited this pass)

**Finding.** Running the existing automation unit suite on 2026-12-29 yields
23 pass / 5 fail:

- `tests/unit/engine/costed-automation.test.ts` (4 tests): the fixture calls
  `buyAutomationAsset(base, 'auto_feeder', undefined, ...)`, which the current
  code refuses because `auto_feeder` now requires a non-empty `linkedId`
  (`automation-assets.ts:160–162`).
- `tests/unit/engine/enh-power-continuity.test.ts` ("an outage pauses exactly
  the power-gated automation"): expects paused entries without `reason`,
  while `pausedAutomationAssetsForState` returns
  `{assetId, kind, loadKw, reason: 'power_unavailable'}`.

**Fix.** Update the fixtures: pass a herd id for `auto_feeder` and match the
published `PausedAutomationAsset` shape. Add the F1 regression test at the same
time.

---

## Verified non-findings (the prompt's suspected seam)

- **Unpowered assets still applying the effect:** **no**. `probe-03` shows both
  the rule and asset loops return `applied: false, reason: 'power_unavailable'`
  and condition/feed unchanged while the grid is down.
- **Under-serviced assets still applying the effect:** **no**. Only
  `conditionPct > 0` assets are returned by `assetForRule`; `probe-04` shows 0%
  stops the effect until `service_automation`.
- **Wear charged twice per Night:** **only** the generator path (F1); every
  other asset kind is single-charged once per Night (`probe-02`, 30-day walk in
  `probe-07-multiday`, boundary probe in `probe-08-year-boundary`).
- **Published helper with no caller:** **none**. Every helper named by the
  prompt and the three lat.md sections has a live caller (see
  `verification.md`).

