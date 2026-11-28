# Verification — robotic milker (re-audit 2026-11-28)

## What was verified, and how

All material claims are **source-verified** by direct reads of current files. No `bun test`, `lat check`, full check chain or live model provider was run. No fixed-seed public-dispatcher probe was run (no operator authorization), so **no claim is `runtime-probed`**. Dated prior outputs are **committed-artifact** only.

## Coverage

| Stage | Document | Evidence class | Result |
|---|---|---|---|
| 1 Identity and profile | `stage-01-identity-and-profile.md` | source-verified | pass with RM-04 |
| 2 Purchase and scale gate | `stage-02-purchase-and-scale-gate.md` | source-verified | pass |
| 3 Rule setup and enabling tools | `stage-03-rule-setup-and-enabling-tools.md` | source-verified | RM-01 resolved (pass) |
| 4 Night execution / advisory trap | `stage-04-night-execution-and-advisory-trap.md` | source-verified | pass with RM-03 |
| 5 Effect on persisted state | `stage-05-effect-on-persisted-state.md` | source-verified | pass with RM-02 |
| 6 Condition decay and service | `stage-06-condition-decay-and-service.md` | source-verified | pass |
| 7 Power and load | `stage-07-power-and-load.md` | source-verified | pass |
| 8 Interaction with enterprise | `stage-08-interaction-with-enterprise.md` | source-verified | pass with RM-02 |
| 9 Observation and alerts | `stage-09-observation-and-alerts.md` | source-verified | pass with RM-05 |
| 10 NAV, resale, repeatability | `stage-10-nav-resale-and-repeatability.md` | source-verified | pass |
| 11 Failure modes and recovery | `stage-11-failure-modes-and-recovery.md` | source-verified | pass |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-and-repeatability.md` | source-verified | technical only |

## Symbol-presence checks (current source)

| Symbol named in prompt | Present? | Current location |
|---|---|---|
| `AUTOMATION_ASSET_KINDS` / `PROFILES` / `MAX_AUTOMATION_ASSETS` / `scaleFor` / `buyAutomationAsset` | yes | `automation-profiles.ts:13/:65`, `automation-assets.ts:19-20` |
| `useAutomationAsset` / `serviceAutomationAsset` / `automationLoadKw` / `automationLoadWithinBackup` / `assetForRule` | yes | `automation-assets.ts`, `scheduler/capacity.ts:263` |
| `AUTOMATION_RULE_KINDS` includes `set_milking` | **yes** | `advanced-systems-state.ts:370-379` (`:376`) |
| `runNightAutomations` routes `set_milking` / `applyAutomationEffect` / `autoMilking` | yes | `automation.ts:522-530/:586-587`, `automation-effects.ts:215-247` |
| `NO_OP_EFFECT_CODES` / `didWork` / `applied` | yes | `automation.ts:54-58/:134-137/:579/:623` |
| `powerAvailable` / `generatorUsable` / `advancePowerNight` / `buyAutomationAsset` tool | yes | `power-system.ts`, `tools/registry/operations.ts` |
| `automationServiceObservation` / `automationAssetConditionAlerts` / `lowGeneratorReserveAlert` | yes (live callers) | `automation-assets.ts:513/:566`, `power-system.ts:605`, `operations.ts:954-955`, `observe-views.ts:2915/:2954` |
| `runTick` / `buildObservation` / `postLedgerEntry` / `assertStateInvariants` | yes | `tick.ts:80`, `observe.ts:2377`, `ledger.ts`, `state/invariants.ts:104` |

## Source-derived arithmetic (no runtime claim)

- Profile values: 18,000,000¢ capital, 900,000¢/yr, 6 kW, 4 h saved, 1.5 h still required, min scale 40, `targetSpeciesIds=['dairy_cow']`, `ruleKind='set_milking'`.
- `autoMilking` stamps `missedMilkings:0`/`lastMilkDay`/`lastMilkYear` but mints no milk lot; graded milk requires the separate collect path (`dairy-operations.ts:659-682`).
- `applied` uses `notes.length > 0`; `didWork` excludes codes in `NO_OP_EFFECT_CODES` — the two disagree (RM-03).

## Not established

- Dispatcher reachability/idempotency at runtime; a fixed-seed 365-day milker profitability; NAV durability; harness-fault freedom; that the Night stamp alone yields saleable milk (it does not at source).

## Scope compliance

Only `prompt_results/entity-readiness/automation/robotic-milker/` was written. Source, tests, config, `lat.md/`, golden artifacts and other audit folders were not modified.
