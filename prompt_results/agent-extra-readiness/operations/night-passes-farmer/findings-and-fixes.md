# Findings and fixes — Night passes farmer

**Verdict: READY-WITH-GAPS.** The ordered Night execution core is live from `runTick` through
`runNightAutomations`, asset effects, scheduler dispatch and finance settlement, with persisted
evidence. Two High findings make the *documented* exact-asset-binding workflow unreachable to the
benchmark's schema-driven provider; Medium/Low findings cover advisory seams, order contracts and
documentation drift.

**Counts:** High **2**, Medium **3**, Low **5** (10 total).

No tests, dispatcher probes or live provider calls were run. Every finding is **source-verified**
and cites a file/symbol plus its live-caller chain. Runtime behavior was not re-probed.

---

## F1 [High] `set_automation` provider schema cannot express `assetId` (exact binding unreachable)

- **Where:** `src/farmbench/tools/registry/operations.ts#set_automation` — description line 424
  (no "asset" word); handler reads `assetId`/`asset_id` at lines 495–531 and validates it against
  the profile's `ruleKind`; `rules.push` at line 544–545. Night advisory explicitly instructs the
  agent to "Call set_automation with assetId and a distinct ruleId to bind one"
  (`src/farmbench/engine/automation.ts#runNightAutomations`, line 762). Docs promise exact bindings
  (`lat.md/scheduler.md#Standing night automations`, line 82; `lat.md/machinery-labor.md`, line 138).
- **Caller chain / mechanism:** `src/farmbench/tools/registry.ts#mutationToolArgKeys` (lines
  392–413) keeps only keys whose `argWords` intersect the tool's description/name/action;
  `argWords('assetId')` → `['asset']` (`registry.ts#argWords`, lines 281–287), which is absent from
  the description. `fallbackInputSchema` (lines 435–465) therefore builds an
  `additionalProperties: false` provider schema without `assetId`/`asset_id`; `TOOL_REGISTRY`
  installs it at lines 859–867. Mutation dispatch validation uses the broad domain schema
  (`registry.ts`, lines 882–884), so a hand-typed call works, but a native schema-driven provider
  cannot emit the key. Generated key table `src/farmbench/tools/input-schema-fallbacks.json`
  confirms `set_automation` has no `assetId`, and `tool-schema-parity.test.ts` does not cover it
  (source read only; not run).
- **Impact:** exact asset binding — the only way to disambiguate the three-asset
  `overnight_work_continuation` kind — is unreachable in the primary AI mode. An ambiguous rule
  is permanently advisory (`assetForRule` returns undefined for >1 candidate,
  `src/farmbench/engine/automation-assets.ts#assetForRule`, lines 345–368), so a real Night effect can
  never be obtained for that kind.
- **Fix:** add `assetId`/`asset_id` to the `set_automation` description so `mutationToolArgKeys`
  keeps them, or give the tool a hand-written `schemaWithExtraArgs('set_automation', 'operations',
  { assetId: { type: 'string' } })` like `sell_automation` does (`operations.ts`, lines 775–777).
  Add a schema-parity assertion for the key. No handler or engine change needed.

## F2 [High] `buy_automation` provider schema cannot express `linkedId`; auto-feeder unreachable

- **Where:** `src/farmbench/tools/registry/operations.ts#buy_automation` — description lines
  710–712 (no "linked" word); handler reads `linkedId` at line 718 and forwards it to
  `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` (lines 147–240). That engine helper
  hard-fails `auto_feeder` without a linkedId (lines 155–157) and refuses duplicates by kind/link
  (lines 162–169). There is no reassignment seam
  (`AUTOMATION_EXCHANGE_CAPABILITIES.automationAssetReassignment === false`, automation-assets.ts,
  lines 758–763).
- **Caller chain / mechanism:** same as F1 — `argWords('linkedId')` → `['linked']`, absent from the
  description, so `registry.ts#mutationToolArgKeys` → `fallbackInputSchema` → `TOOL_REGISTRY` drops
  it from the provider schema. `input-schema-fallbacks.json` lists `buy_automation` with
  `['action','assetKind','kind','linkedId']` in the *generated key table*, but the final provider
  schema is narrowed again by `mutationToolArgKeys`.
- **Impact:** a schema-driven agent cannot buy an `auto_feeder` at all (engine rejects the call),
  and cannot link a robotic milker, scraper or dryer to a specific herd/field. An unlinked milker
  acts on every dairy herd (`automation-effects.ts#autoMilking`, lines 369–407), which is a
  different outcome from the documented "linked assets act only on their linked herd".
- **Fix:** add `linkedId`/`linked_id` to the `buy_automation` description or hand-written schema,
  and add schema-parity coverage. Optionally make `buyAutomationAsset` echo the ignored `linkedId`
  on its rejection path so the caller sees why the feeder was refused.

---

## F3 [Medium] Rule execution order is storage order with no published canonical order

- **Where:** `src/farmbench/engine/automation.ts#runNightAutomations`, line 564
  (`for (const rule of rules)`) and lines 785–793 (`wornAssets` guard); `set_automation` appends or
  replaces in place at `operations.ts` lines 544–545.
- **Why:** order affects outcomes when two rules resolve to the same asset — the first executes and
  the second records `asset_already_executed_tonight`. No doc publishes a kind order and no
  assertion pins it. Deterministic for replay, but not an agent-facing contract.
- **Fix:** sort by `(kind, id)` before the loop, or document insertion order in
  `lat.md/scheduler.md#Standing night automations` and expose `ruleOrder` in
  `observe-views.ts#projectAutomationView`.
- **Note:** prior audit F3 remains open; prior F4 (no record for skipped duplicate rules) is
  resolved by lines 785–793.

## F4 [Medium] `no_execution_seam` conflates "no asset" with "ambiguous binding"

- **Where:** `automation.ts#runNightAutomations`, lines 749–766 — both cases emit the same
  execution `reason: 'no_execution_seam'`; only the prose notice differs. Resolution authorities
  are `automation-assets.ts#assetsForRuleKind` (lines 330–339) and `#assetForRule` (lines 345–368).
- **Why:** an agent cannot branch on a machine-readable field to decide between
  `buy_automation` (no asset) and `set_automation ... assetId` (ambiguous). Compounded by F1.
- **Fix:** emit `no_matching_asset` / `ambiguous_asset_binding` plus
  `matchingAssetIds?: string[]` on `AutomationExecution` (`automation.ts`, interface at lines
  75–83), mirrored into the `AUTOMATION_EXECUTED` notice data and observation `lastNight`.
- **Note:** prior audit F2 remains open.

## F5 [Medium] `security` is a published rule kind with no direct state effect

- **Where:** `AUTOMATION_RULE_KINDS` includes `security`
  (`src/farmbench/engine/state/advanced-systems-state.ts`, lines 371–378); its assets
  `security_camera` and `generator_auto_transfer` are `notice_only`
  (`automation-assets.ts#AUTOMATION_ASSET_EFFECTS`, lines 708–720) and return unchanged state
  (`automation-effects.ts#applyAutomationEffect`, lines 1024–1045). Real theft deterrence is a
  *different* pass: `farm-security.ts#theftDeterrenceFactor` (line 485) called by
  `finance/transfers-night.ts` (line 211). `get_automation_status` discloses this at
  `operations.ts` lines 919–924.
- **Why:** the standing rule itself can never change state or a decision; only asset presence plus
  a separate finance pass does. Under the audit criterion this is advisory-only. A powered camera
  also loses one condition point per Night via the `didWork` override in `automation.ts` lines
  247–256 even though its effect mutates nothing — undocumented in the `notice_only` label.
- **Fix:** either give the rule a real Night effect (e.g. a seeded deterrence roll booked in the
  automation pass) or relabel `security` as advisory/detection-only in the kind list docs and
  status tool, and document the nightly wear of notice-only cameras.
- **Note:** prior audit F1 remains open with this clarification.

---

## F6 [Low] Documentation contradiction: rules "after" vs "before" the scheduler pass

- **Where:** `lat.md/scheduler.md#Standing night automations`, line 82 says `runNightAutomations`
  "applies enabled rules after the scheduler pass"; `#Scheduling loop`, line 63 and the code
  (`scheduler/index.ts#createSchedulerSystem`, lines 2307–2315 vs dispatch at 2528–2536) say the
  runner fires first inside the scheduler system.
- **Fix:** change line 82 to "applies enabled rules before the scheduler's Night dispatch (and
  before the later finance composer at canonical slot 13)".

## F7 [Low] Post-rule asset sweep has an effectively unreachable execution arm

- **Where:** `automation.ts#runNightAutomations`, lines 807–845. `boundAssetIdsForRules`
  (`automation-assets.ts`, lines 378–394) uses the same `assetForRule` resolution as the rule loop,
  so every bound asset is already in `wornAssets` when the sweep runs; only its `no_enabled_rule`
  and `power_unavailable` reporting branches are live.
- **Fix:** remove the `executeAutomationAsset` call from the sweep (keep the reporting branches) or
  add a comment/test pinning it as a defensive no-op. No behavior change for reachable states.

## F8 [Low] Evening prompt names non-existent "drying/manure rules"

- **Where:** `src/farmbench/providers/prompt.ts`, line 641 ("standing drying/manure rules"); the
  closed kind list has no such kinds (`advanced-systems-state.ts#AUTOMATION_RULE_KINDS`); a literal
  call is refused at `operations.ts#set_automation` lines 448–453.
- **Fix:** reword to "`overnight_work_continuation` rules bound to a grain_dryer_controller or
  auto_scraper asset".

## F9 [Low] No `lastAutomationNight` evidence when the agent sets no rules

- **Where:** `automation.ts#runNightAutomations`, line 862 (`if (executions.length > 0)`);
  `observe-views.ts#projectAutomationView`, lines 2711–2713, 2762–2774 (`lastNight` null). Opening
  state has no `automation` rules/assets (`scenario.ts#buildStartingState`), and no scripted driver
  registers them (only the counterfactual fixture `runner/lifecycle-drivers-environmental.ts`
  inserts an asset).
- **Why:** a fixed-seed noop/scripted 365-day year produces no automation evidence even though
  preamble night passes ran, so the lens is cosmetic without agent action.
- **Fix:** always stamp `lastAutomationNight` with an empty `executions` array (plus an `enabledCount`
  and ordered `passes` list) so the desk distinguishes "no rules" from "runner skipped".

## F10 [Low] Rule-kind set and asset-profile set are separate authorities

- **Where:** `automation-assets.ts#automationRuleAssets` (lines 734–752) derives rule names from
  `AUTOMATION_ASSET_PROFILES[].ruleKind`, while `set_automation` (`operations.ts`, lines 448–453)
  and `invariants-advanced-systems.ts#assertAutomation` (lines 163–186) validate against the literal
  `AUTOMATION_RULE_KINDS`. They agree today; no live assertion enforces it.
- **Fix:** assert set equality at module load or in `assertAdvancedSystemsState`, so a profile edit
  cannot advertise an unsettable kind or leave a settable kind without an executor.

---

## Verified working (no defect found)

- **source-verified** `runNightAutomations` has exactly one live caller, `scheduler/index.ts#createSchedulerSystem` (lines 2307–2314), and fires once per Night close via `runTick`'s `completedClock.phase === 'night'` boundary.
- **source-verified** all six rule kinds have a live executor; seven of nine asset kinds mutate real seams through `applyAutomationEffect`.
- **source-verified** ordered pipeline: five preamble passes → rules in persisted order → asset sweep → protected structures → power advance → persisted execution log → `AUTOMATION_EXECUTED` notices → carry-over/resume → dispatch → finance → scoring/observation.
- **source-verified** `get_automation_status` and `Observation.infrastructure.automation` expose rules, kinds, assets, labour, service state and last-night executions before the agent acts.
- **source-verified** all named night helpers have live callers (`buyAutomationAsset`, `serviceAutomationAsset`, `boundAssetIdsForRules`, `applyAutomationEffect`, `installedSecurityCameras`, `automationRepairCostCents`, `automationRuleAssets`, `installGenerator`, `assertAdvancedSystemsState`). No uncited dead helper found in this lens.
- **runtime-probed** none, per operator instruction. Static file/symbol evidence only.
