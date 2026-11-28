# Findings and fixes — night-asset-effects-farmer

Severity: Critical → High → Medium → Low. Every finding cites either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe run against the current source.

**Evidence labels:** source-verified = traced in current `src/`; runtime-probed = re-ran a `--seed 1` probe this audit; committed-artifact = pre-existing committed probe output retained as evidence.

**Seed-1 run used throughout:** `farmbench run --seed 1` → 1460 steps, NAV 12,083,605 cents, finalHash `26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf`, via the `noop_loop` driver. No live model provider was invoked.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | All automation refusals announced as AUTOMATION_EXECUTED |
| F2 | Low | Full-season asset-effect evidence not produced by the no-op driver |

---

## F1 — Medium: Scheduler over-reports refused executions as executed

**Source:** `scheduler/index.ts#createSchedulerSystem:1856-1880` maps every entry in `automation.executions` to a notice with code `AUTOMATION_EXECUTED` and message `Night rule …`, without checking `execution.applied`.

**Live caller chain / probe:** `createSchedulerSystem.run` ← `runTick` (Night) ← `runNightAutomations`. `automation.ts:589-619` emits records with `applied: false` for `no_enabled_rule`, `power_unavailable`, and `:400-613` for `field_missing`, `above_threshold`, `no_execution_seam`, `already_scheduled`, `asset_already_executed_tonight`.

**Evidence:** source-verified

**Impact:** An agent cannot trust the notice stream to know whether an asset actually applied its effect; the negative probe's causal reason is hidden behind a success-looking notice.

**Fix:** Emit `AUTOMATION_EXECUTED` only when `applied === true`; map refusals to their existing reason codes. Add a notice-level assertion to the stage-8 integration test.

---

## F2 — Low: No full-season automation settlement probe

**Source:** `README.md#Development` documents the `noop_loop` driver as the `farmbench run --seed 1` default; it advances phases without buying or powering assets.

**Live caller chain / probe:** Runtime probe: `bun run farmbench run --seed 1` → 1460 steps, NAV 12,083,605, hash `26d5020f…`; the run had zero assets/rules, so all once-per-Night evidence came from focused source traces rather than a settled season.

**Evidence:** runtime-probed, source-verified

**Impact:** The prompt's stage-8 evidence requirement (one effect + one wear charge per night in settled state) is not met by the shipped driver.

**Fix:** Add a scripted driver segment that buys, powers, services and runs an asset across Nights, and publish per-Night effect/wear counts in the run result.

---

## Now-fixed / resolved since the previous audit

- **Doc claimed "continuous automation" with no rule — resolved** — `lat.md/scheduler.md#Capital automation:73` now states that a serviced, powered asset acts at Night only when an enabled rule binds it, and `automation.ts:583-587` documents the rule authority. The rule requirement remains, but the hidden doc/behavior mismatch is gone. Evidence: source-verified.
- **Notice-only camera/generator charged wear — resolved** — `NO_OP_EFFECT_CODES` (`automation.ts:54-60`) now includes `AUTOMATION_SECURITY_MONITORED` and `AUTOMATION_GENERATOR_READY`; `executeAutomationAsset:134-140` therefore does not wear an asset that only emits a same-state notice. Evidence: source-verified.
- **Profile symbol citation drift — resolved** — `lat.md/scheduler.md#Capital automation:73` now links `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` (the definition file) rather than only the re-export. Evidence: source-verified.

## Verified working (not findings)

- `AUTOMATION_ASSET_PROFILES` is defined at `automation-profiles.ts:65` and re-exported by `automation-assets.ts`; it governs capital, maintenance, power and residual-labour bands and is consumed by `buyAutomationAsset`/`runNightAutomations` (source-verified).
- `powerAvailable` (`power-system.ts:155`) is a real gate: `automation.ts:601` and `:547` refuse an asset when power is unavailable and record `power_unavailable` (source-verified).
- `serviceAutomationAsset` (`automation-assets.ts:444`, tool at `tools/registry/operations.ts:904`) restores eligibility after wear (source-verified).
- `useAutomationAsset` is called once per asset per Night through the `wornAssets` dedup (`automation.ts:591`, `:138`), so multiple rules cannot double-charge wear (source-verified).
- `applyAutomationEffect` (`automation-effects.ts:507`) is invoked by `executeAutomationAsset` (`automation.ts:127`) from `runNightAutomations` once per bound asset per Night; effects post through inventory/herd seams (source-verified).

## Scope guardrails observed

Farmer home life, post-death succession, unrelated tech trees, and marketing were not audited except where the named lens directly changes them. No source, test, config, lat.md, prompt, or reference artifact was modified.
