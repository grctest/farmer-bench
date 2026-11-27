# Night-asset-effects farmer — readiness audit index

Scope: one narrow systems lens — **powered, serviced automation assets apply their Night effect and wear exactly once per Night**. Fixed-seed (`--seed 1`) agent persona, public tool surface, no live model provider. Out of scope: home life, succession, unrelated utility/nutrient/market tech trees.

## Evidence conventions

- **[source-verified]** = exact file/symbol plus live caller chain in the current tree.
- **[runtime-probed]** = command/probe actually run in this audit (scripts in `/tmp/opencode/fb020-probes/`, Bun 1.4.5, `FARMBENCH_DATA_DIR=/tmp/opencode/fb020-data`). Pre-existing files in this folder were treated as stale hypotheses, not evidence.

## Probes actually run

| Probe | Observed |
|---|---|
| `bun /tmp/opencode/fb020-probes/state.ts` | security camera with grid down → rule and asset executions both `power_unavailable`; `applyAutomationEffect` returns `AUTOMATION_SECURITY_MONITORED` with **state unchanged**; `useAutomationAsset` charges 100→99 then 99→98 when called twice directly; `serviceAutomationAsset` restores 100 |
| `bun /tmp/opencode/fb020-probes/state2.ts` | two enabled rules bound to one powered camera → first `asset_executed`, second `asset_already_executed_tonight`; condition after the Night = **99** (one wear charge) |
| `bun run farmbench run --seed 1` | 1460 steps, NAV 12,083,605 cents, hash `26d5020f…` |
| `bun run farmbench smoke --seed 1` | 4 phases advanced |

## Stage documents

1. [Orientation](01-orientation.md) — profiles, power and service state exposed before Night.
2. [Asset profiles](02-asset-profiles.md) — `AUTOMATION_ASSET_PROFILES` effect/wear/maintenance authority.
3. [Power gate](03-power-gate.md) — `powerAvailable` and backup-load check.
4. [Service gate](04-service-gate.md) — `serviceAutomationAsset`, worn-out assets and rule binding.
5. [Use](05-use.md) — `useAutomationAsset` and the once-per-Night `wornAssets` set.
6. [Night effect](06-night-effect.md) — `applyAutomationEffect` and notice-only assets.
7. [Negative probe](07-negative-probe.md) — cut power / let service lapse.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what the seeded year proves.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **F1 (High)** — the docs promise an unbound but serviced/powered asset acts every Night ("continuous automation"), but `runNightAutomations:586-598` requires an enabled rule (`boundAssetIdsForRules`), so purchased capital can idle forever.
2. **F2 (High)** — notice-only assets (`security_camera`, `generator_auto_transfer`) are charged wear because their effect notes are absent from `NO_OP_EFFECT_CODES` (`automation.ts:54-58`); probe: camera state unchanged yet condition 100→99.
3. **F3 (Medium)** — the scheduler emits `AUTOMATION_EXECUTED` notices for **every** execution record, including `applied: false` power/service refusals (`scheduler/index.ts:1865-1877`), over-reporting Night execution to the agent.

## Documentation grounding

Read: all non-test `lat.md/*.md` files (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) and root `README.md`. Primary: `lat.md/scheduler.md#Capital automation`, `lat.md/scheduler.md#Standing night automations`, `lat.md/land-water.md#Farm utilities`, `lat.md/simulation.md#Tick ordering`, `lat.md/tool-catalog.md#Info, compliance, and systems`, `README.md#Rulesets`.
