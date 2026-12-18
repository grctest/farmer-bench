# Stage 4 - Night execution and the advisory trap

**Verdict: Partially functional.** The Night loop does resolve a serviced,
powered camera and does emit `no_execution_seam` + `AUTOMATION_RULE_ADVISORY`
when it cannot. But the camera's execution is a notice-only no-op recorded as
`applied: true` (SC-02), the advisory for a worn camera names the wrong tool
(SC-06), and the rule binding never controls the deterrence the camera exists
for (SC-01).

Basis: seed `farmbench` · ruleset `realism_v1` · standard opening (10,000,000¢) ·
horizon 365 days / 1,460 ticks · no runtime probe (not re-probed).

## Evidence matrix

| Element | What the source shows | Evidence class |
|---|---|---|
| Tool/schema | No agent tool runs at Night (Night is non-interactive); `runNightAutomations` is an engine function invoked by the scheduler tick system. | source-verified |
| Registration / availability predicate | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` calls it only when `completedClock.phase === 'night'`, with the tick seed or the default. | source-verified |
| Handler | `src/farmbench/engine/automation.ts#runNightAutomations` (lines 547-876): infrastructure/drainage/waste/maintenance/labour passes, then enabled rules, then the bound-asset pass, then `advancePowerNight`. | source-verified |
| Engine mutation | Rule loop: `executeAutomationAsset` → `applyAutomationEffect` → `applyAssetEffect` notices → `useAutomationAsset` wear. Persistent writes: notices, asset condition, `extendedSystems.lastAutomationNight`. | source-verified |
| Scheduler / Night caller | `createSchedulerSystem.run` (`scheduler/index.ts:2307-2314`), called once per Night tick from `runTick`'s canonical system order. | source-verified |
| Persisted state / invariants | `lastAutomationNight { yearIndex, day, executions }`; notices bounded by unique ids; asset condition invariant 0..100. | source-verified |
| Observation | `get_power_status.lastNightExecutions`; `projectAutomationView.lastNight` and per-asset `lastRun`; `AUTOMATION_EXECUTED` notices. | source-verified |
| Ledger / NAV settlement | No ledger posting for a camera execution; wear reduces the NAV automation bucket (stage 10). | source-verified |
| Exact source symbol | `runNightAutomations`, `executeAutomationAsset`, `applyAssetEffect`, `AutomationExecution`, `NO_OP_EFFECT_CODES` | source-verified |
| Evidence class | All rows source-verified; runtime not re-probed. | source-verified |

## Trace

- **Tool / schema.** The Night is closed to agent calls; the agent commits
  rules in the Evening (`set_automation`) or earlier.
- **Registration / availability.** The scheduler owns the call; the default
  seed is `'farmbench'` when the tick supplies none (`automation.ts:550`).
- **Handler.** For each enabled rule the loop resolves one asset. A serviced
  camera passes `assetForRule`; then `powerAvailable && automationLoadWithinBackup`
  must hold; then `executeAutomationAsset` runs.
- **Engine mutation.** `applyAutomationEffect('security_camera')` returns the
  same state and one `AUTOMATION_SECURITY_MONITORED` note. `executeAutomationAsset`
  treats that note as work when the camera is powered
  (`monitoredCamera`), so `didWork` is true, `useAutomationAsset` decrements
  condition by 1, and the execution log records `applied: true`. No other
  camera state changes.
- **Scheduler / Night caller.** After the asset pass, `advancePowerNight`
  burns generator fuel / advances the outage, then the finance system later
  settles theft with the post-wear state (stages 7-8).
- **Persisted state / invariants.** Condition and `lastAutomationNight` are the
  durable deltas; `assertStateInvariants` runs after the tick.
- **Observation.** The execution record and the `AUTOMATION_EXECUTED` notice
  disclose the result; `projectAutomationView` shows `applied` and `reason`.
- **Ledger / NAV.** No cash move; NAV moves by the wear (4,000¢ per point at
  the 400,000¢ basis).
- **Exact source symbol / evidence.** `automation.ts:226-262`,
  `automation.ts:743-802`, `automation-effects.ts:1024-1034` -
  source-verified.

## Stage checks

| Check | Result |
|---|---|
| Default seed `farmbench` | PASS (`automation.ts:550`) |
| Runs the rule only when a serviced asset exists | PASS (`assetForRule` filters `conditionPct > 0`) |
| Runs only when power reaches the asset | PASS (rule loop power gate; asset loop power gate) |
| Otherwise `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | PASS for a missing or worn asset, with SC-06 on the message |
| Advisory path changes no state | PARTIAL: it appends a bounded notice (documented) but `applied` is false; no economic state changes |
| Advisory-only rule is not silently counted as a working loop | PASS: `applied: false`; the camera's notice-only execution is a different case (SC-02) |
| A worn bound camera is logged as worn | FAIL: the rule logs `no_execution_seam` while the asset pass logs `no_enabled_rule` (part of SC-06) |

## Findings

- **SC-02 (Medium):** notice-only effect counted as `applied: true` and worn.
- **SC-06 (Medium):** wrong enabling tool and misleading `no_enabled_rule`
  reason for a worn, bound camera.
- **SC-01 (High):** the rule/Night loop is not the path that produces the
  camera's real effect (covered in stage 5).
