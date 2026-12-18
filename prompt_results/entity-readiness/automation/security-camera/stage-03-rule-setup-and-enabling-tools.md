# Stage 3 - Rule setup and enabling tools

**Verdict: Partially functional.** The rule kind exists, is validated and binds
the camera through `assetForRule`, but the exact-binding key (`assetId`) that
the Night advisory tells the agent to use is absent from the provider-visible
`set_automation` schema (SC-17), and a worn camera's advisory names
`buy_automation` instead of `service_automation` (SC-06).

Basis: seed `farmbench` · ruleset `realism_v1` · standard opening (10,000,000¢) ·
horizon 365 days / 1,460 ticks · no runtime probe (not re-probed).

## Evidence matrix

| Element | What the source shows | Evidence class |
|---|---|---|
| Tool/schema | `set_automation` (`operations`, `M/A/E`, order 59.5). Generated provider schema after narrowing: `action, amount, cancel, enabled, field_id, herd_id, rule_id, rule_type, triggerPct` - `assetId` is not advertised. Dispatch validation uses the broad closed operations schema, which does accept `assetId`. | source-verified |
| Registration / availability predicate | One entry, no `available`/`prerequisite`; usable with zero assets (an intent rule is allowed). | source-verified |
| Handler | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` (lines 420-555): cancel by `ruleId`; validate kind; bound `triggerPct` 0-100 and `amount` 0-24; validate field/herd ids; for a supplied `assetId` require the asset to exist, its profile `ruleKind` to equal the rule kind, feeder/herd agreement, and no other enabled rule on that asset. | source-verified |
| Engine mutation | Writes `state.automation.rules` (append or replace by id). No ledger posting. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/automation.ts#runNightAutomations` calls `assetForRule(next, rule.kind, rule.herdId ?? rule.fieldId, rule.assetId)` for every enabled non-irrigation rule, and `boundAssetIdsForRules` derives the bound set for the asset pass. | source-verified |
| Persisted state / invariants | `AutomationRuleState[]` validated by `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAutomation` (unique non-empty ids, known kind, boolean enabled, valid created date, bounded trigger/amount). The invariant does not check `assetId` against installed assets. | source-verified |
| Observation | `get_automation_status` returns `rules` and `ruleAssets` (rule kind → asset kinds/effects). `projectAutomationView` returns each rule and a per-asset `ruleBound` flag. No tool output labels a rule "unbound intent". | source-verified |
| Ledger / NAV settlement | None for rule setup. | source-verified |
| Exact source symbol | `AUTOMATION_RULE_KINDS`, `AutomationRuleState`, `assetForRule`, `assetsForRuleKind`, `boundAssetIdsForRules` | source-verified |
| Evidence class | All rows source-verified; runtime not re-probed. | source-verified |

## Trace

- **Tool / schema.** `set_automation` with `ruleType: "security"` (or
  `rule_type`) creates rule id `AUTO-security` unless `rule_id` is supplied.
  `assetId` is read by the handler but is not in the provider schema because
  `mutationToolArgKeys` keeps only keys whose words appear in the tool
  description and the description never says "asset".
- **Registration / availability.** No gate: an agent can create the rule before
  owning any asset (an intent), which is the documented design.
- **Handler.** `AUTOMATION_RULE_KINDS` is exactly
  `irrigation_timer, frost_heater, auto_feeder, security,
  overnight_work_continuation, set_milking`; `security` is accepted.
- **Engine mutation.** The rule is persisted; the handler returns the rule as
  `data`.
- **Scheduler / Night caller.** For a camera-only farm, `assetForRule` with the
  `security` rule resolves the single serviced camera (or the single serviced
  generator if that is all that exists). With both a camera and a generator and
  no `assetId`, it returns `undefined` and the Night records
  `no_execution_seam` plus `AUTOMATION_RULE_ADVISORY`.
- **Persisted state / invariants.** Rules survive the year boundary; they are
  not cleared by the clock.
- **Observation.** `get_automation_status.ruleAssets` shows `security` →
  `[generator_auto_transfer, security_camera]` with both effects
  `notice_only`. The per-asset `ruleBound` flag exists only in the observation
  view, not in the tool.
- **Ledger / NAV.** Nothing posts.
- **Exact source symbol / evidence.** See matrix - source-verified.

## Stage checks

| Check | Result |
|---|---|
| `AUTOMATION_RULE_KINDS` is the exact six-kind list | PASS (`advanced-systems-state.ts:371-378`) |
| `assetForRule` binds `security_camera` to the `security` rule | PASS when unambiguous or `assetId`-bound |
| An unbound rule is reported as an intent | PARTIAL: it is stored and the Night emits `AUTOMATION_RULE_ADVISORY`, but no status field labels it unbound |
| The agent is told the exact enabling tool to buy/service the matching asset | PARTIAL: buy path named; service path not named when a worn asset exists (SC-06) |
| Exact `assetId` binding is exposed in the provider schema | FAIL (SC-17) |

## Findings

- **SC-17 (Medium):** `set_automation`'s provider-visible schema omits
  `assetId`, the key the Night advisory instructs the agent to use.
- **SC-06 (Medium):** a worn-out camera produces an advisory pointing at
  `buy_automation`, which refuses with `PRECONDITION_FAILED`; the correct
  enabling tool is `service_automation`.
- **Note (not a finding):** `security` is shared by the camera and the
  automatic-transfer generator. Two assets and one unbound rule is ambiguous by
  design; the advisory says so and asks for `assetId`.
