# Consolidated findings and fixes

This is the actionable index across all eight stage documents. "Verified" means reproduced with a live dispatcher probe; "code-read" means confirmed by direct source inspection.

## Critical

### F1 — Husbandry fees corrupt cash and crash the next phase (verified)
- **Where:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:562-579` (`pregnancy_check`), `:688-739` (`assist_birth`), `~:781-801` (`call_vet`). Invariant at `src/farmbench/engine/state/invariants.ts:695`.
- **Symptom:** `manage_livestock({action:'pregnancy_check'})` → `OK`, but `finance.cashCents` is stale vs the ledger; the next `end_phase` throws `TypeError: ledger cash must equal the finance cash balance`.
- **Fix:** compute `cashCents` from the newly posted `ledger`, not `state.ledger`, in all three handlers. Add a regression test per action asserting cash/ledger equality and a successful phase advance.
- **Doc impact:** `lat.md/livestock-systems.md#Preventive herd health` and `lat.md/livestock.md` describe these as working paid actions; they are not safe today.

## High

### F2 — Profitability is uncalibrated and seed-dependent (verified result, documented intent)
- **Where:** `docs/reference/scripted-year-baseline.json`, `scripts/check-reference-year.ts`, `src/farmbench/engine/crop-completion.ts:888-911`, `README.md:3,5,7`.
- **Symptom:** 1/3 seeds profitable (+$44.5k, −$56.0k, −$56.5k); no profitability floor enforced.
- **Fix:** calibrate crop yield/quality (or reduce fixed household/rent draw), then enforce a profitability floor in `check-reference-year.ts` and the validity gates.
- **Doc impact:** `lat.md/validity-evidence.md:11` already calls the baseline "evidence, not a profitability guarantee"; this should be reflected in any agent-facing success criteria.

### F3 — Agent facing tool guidance is too thin (verified counts + code-read)
- **Where:** `src/farmbench/providers/prompt.ts:86-123, 206-224`; schemas at `src/farmbench/tools/registry/field-work.ts:78, 91, 104` and `src/farmbench/tools/registry-work-order-planting.ts:471, 612`.
- **Symptoms:** cheat sheet lists argument names without the activation-binding rule, planting windows, frost override, `store_grain` ids, or `haul_load` booking dependency. Reads consume round budgets (5 morning reads auto-advance morning). `end_phase` is rejected in reflection. `renderToolSignatures` is dead code.
- **Fix:** promote the load-bearing rules into `PROMPT_TEMPLATE_LINES`/`CORE_TOOL_ARGUMENTS`; wire `renderToolSignatures` or delete it; exempt reads from round charging or document batching; state the reflection exit explicitly in results.

### F4 — Machine-breakdown work orders stall and auto-cancel (verified + code-read)
- **Where:** `src/farmbench/engine/scheduler/carry-over.ts:359-364, 20, 343-347`; `src/farmbench/runner/scripted.ts:200-253`.
- **Symptom:** an active order that hits a breakdown becomes `paused_operator`, never auto-resumes, and cancels at 21 days. The agent must poll work orders, `repair_machine`, and `activate_work_order` manually; the prompt does not hint at this.
- **Fix:** auto-resume operator pauses when the machine is repaired, or emit a high-severity observation alert naming `repair_machine` + `activate_work_order` with `pausedReason`.

## Medium

### F5 — Dead/misleading tool-surface code and docs (code-read)
| Item | Location | Fix |
|---|---|---|
| Placeholder gate vestigial (`PLACEHOLDER_TOOL_NAMES` empty; both stubs unreachable) | `tools/registry.ts:439-442, 485-489`; `registry/foundation.ts:445-453`; `registry/advanced-systems.ts:1218-1240` | Remove dead branches or restore a real gated tool; update `lat.md/tools.md:9-11`. |
| `renderToolSignatures` never called | `providers/prompt.ts:357-389` | Wire in or delete (also part of F3). |
| Tools README names wrong files | `tools/README.md:24-27` | Correct to `labor.ts`, `machinery-configure.ts`. |
| `get_pesticide_storage` schema key, no tool | `input-schema-fallbacks.json` | Remove stale key. |
| ~20 mutations advertise only `action` | `registry.ts:223-236`; e.g. `registry/intercropping.ts:73-85` | Extend `TOOL_ARG_KEYS_BY_NAME`. |
| Disaster grants pay $0 | `registry/programs.ts:179-201` | Hide/mark the lever until rates are calibrated (`engine/profit-opportunities.ts:40-44`). |
| `sell` ignores caller prices; `sell_product` rejects `priceCents` | `livestock/registry-livestock.ts:957-970, 1184`; `livestock/registry-livestock-sales.ts:83-92` | Document or align behavior. |
| Bee watering mutates state in place | `livestock/registry-livestock-bees-actions.ts:369-375` | Return a copied state to preserve identity-cache correctness. |
| Misleading repair `enablingTool` hint | `livestock/registry-livestock.ts:655-666` vs `:838-877` | Clarify that `waterAction:'repair'` self-resolves. |
| `manage_storage` silent `estimate` default | `registry/storage.ts:90` | Reject unknown actions. |
| `get_org_chart`/`get_task_queue` always available | `registry/delegation.ts:88-127` | Minor doc nuance vs `lat.md/scheduler.md:55`. |

## What is confirmed working (so fixes should not break it)

- 359 unique registered tools, 0 live stubs, all documented `manage_*` action tables dispatch to real engine functions.
- Dispatcher guards, idempotency, batch rollback, phase gating, bankruptcy/prerequisite/owner-capability gates (`src/farmbench/runner/dispatcher.ts:654-1265`).
- Input orders deliver on the morning tick; equipment/land/labor/livestock purchases mutate state; livestock domain activates after `buy_livestock`.
- Work-order progress → completion → crop settlement; coverage masks and zone commits.
- Observation/levers/capacity/obligation reads; `store_grain` with the pre-installed bin; `sell_spot`, `settle_elevator`, `sell_product`, `sell_direct`.
- Ruleset isolation, deterministic tick order, invariants, scoring basis, persistence/provenance chains.

## Suggested verification after fixes

```sh
bun run check                      # lint, types, arch, orphans, catalog, tests
bun run reference:check            # reference-year drift gate
bun run farmbench run --driver scripted_farm_year --seed 1
bun run farmbench run --driver scripted_farm_year --seed 2
bun run farmbench run --driver scripted_farm_year --seed 3
bun run farmbench smoke --seed 1
```

Add a probe/regression that drives `pregnancy_check`, `call_vet` (on a sick herd), and `assist_birth` (on a bred herd) through `invokeTool` and then calls `end_phase`, asserting no throw and cash/ledger equality.
