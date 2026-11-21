# The sprayer-hygiene farmer - agentic readiness audit (v3)

## Scope

This folder audits one narrow strategy: a chemical-handling steward whose edge is clean equipment - registering sprayers, cleaning changeovers, disposing rinsate legally, notifying pollinators, and keeping every application inside its label. The question is whether that spray-hygiene tech tree works end-to-end through the **public tool surface** over a 365-day season. Pest-threshold strategy, beneficials, fertility, marketing, livestock, home life, and succession are out of scope except where a spray-hygiene decision changes them.

This is a genuine re-analysis of the current tree. No `agent-readiness/` or `agent-readiness-v2/` folder existed for this scenario, so all findings are derived from current source and fixed-seed (`1`) dispatcher probes. The v3 sibling `agent-readiness-v3/identity-preserved-contract-grain-farmer/` was read for format and for its shared cleanout-gate residuals.

## Method

- Grounded in all non-test `lat.md/*.md` docs plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/compliance-trade`, `lat.md/precision-agronomy`, `lat.md/tool-domains`, `lat.md/community-welfare`, `lat.md/crops`, `lat.md/crop-operations`, `lat.md/scheduler`, `lat.md/agent-readiness`, and `lat.md/testing-readiness`.
- Adopted the persona of an agent playing a full 365-day season through public tools with fixed seed `1`; no live model provider was used.
- Probes used `createRun({ seed: '1' }) -> createSession -> invokeTool` via Bun at `/workspace/.tools/bun`. Probe files live in `/tmp/opencode/probe-sprayer-*.ts`. Where normal play could not produce a state (residue), a state-derived injection through the published engine helper `recordSprayResidue` was used to verify the downstream gate in isolation; this is called out explicitly where used.
- "Probe" means reproduced through the dispatcher on seed `1`; "code-read" means confirmed by direct source inspection. All cited `src/<path>:<line>` locations were checked against the current tree.

## Bottom line (fresh)

The spray-hygiene tech tree is **wired and mostly functional as priced bookkeeping, but its central changeover mechanic is dead in normal play**. Registration, priced cleanout, legal/illegal rinsate with seeded detection, pollinator notices, storage expiry decay, residue/risk alerts, and contamination efficacy debits all mutate real state and are reachable through `manage_sprayer`, `spray_field`, and the work-order settlement path. The post-v2 `manage_sprayer clean` snapshot crash is FIXED and verified (`cleanSprayer` drops residue keys by rest-destructuring at `src/farmbench/engine/sprayer-hygiene.ts:295-306`; probe: `clean` OK, 4000c, no throw).

What is broken or thin **now**:

1. **CRITICAL (still-open):** residue is never written when a spray work order completes, so uncleaned-changeover detection never fires in a real season. `completeWorkOrder` clears `machineId` to null (`src/farmbench/engine/scheduler/work-orders.ts:1053-1065`) before the scheduler settles the order (`src/farmbench/engine/scheduler/index.ts:1244`), and `applySprayWorkOrder` returns early on `machineId === null` (`src/farmbench/engine/crop-operations.ts:785-792`), skipping `recordSprayResidue`. Probes: after a completed broadleaf spray the machine record stayed `{machineId}` with no residue, and a following grass spray on the same machine was accepted (no `UNCLEANED_CHANGEOVER`). A residue-injected probe proves the gate itself works - the wiring, not the logic, is missing. This is the still-open gap already noted in `lat.md/testing-readiness#Guard coverage`.
2. **HIGH (NEW):** the changeover override has a schema/handler alias split. The fallback schema advertises `unclean_override` but `createSprayWorkOrder` only reads `uncleanOverride` (`src/farmbench/tools/registry-work-orders.ts:905`), so `unclean_override:true` is silently ignored and the gate still rejects; only camelCase works. The parallel `rateLPerAc` alias passes schema but is ignored by the handler, yielding a confusing `VALIDATION_ERROR` (`:886-897`).
3. **HIGH (NEW):** the pollinator notice and pesticide-storage decay are display-only. `notifyPollinators` writes a row nothing reads, and `storageEfficacyFactor` is only consumed by the `status` tool response (`src/farmbench/tools/registry/sprayer-hygiene.ts:150-155`); neither changes the label's pollinator check nor spray efficacy at settlement.
4. **HIGH (NEW):** in the standard ruleset every label cut is priced, never blocking. `applySprayLabelChecks` calls `checkApplicationLabel` but ignores its `allowed` verdict (`src/farmbench/tools/work-order-label-checks.ts:166-174`); only the `realism_v1` zoned path blocks on four legal-mirror reasons (`:226-232`). The standard path also omits `distanceToSensitiveM`, `harvestDay`, `hoursSinceApplication`, and `plantBackElapsedDays` (`:147-163`), so BUFFER/PHI/REI are never recorded and PLANT_BACK is recorded spuriously on every labelled spray.
5. **HIGH (still-open):** no closed, profitable year. A 365-day seed-1 hygiene routine ends at profit -5,425,987c (`completed`), and the reference baseline loses 5,634,594c at seed 1 (`docs/reference/scripted-year-baseline.json:20`). There is no hygiene lever in `get_profit_levers` and no NAV bucket for clean equipment.

Hygiene is therefore **not cosmetic** (cleanout, rinsate, fines, and contamination debits are real costs/effects) but it is **not decisive** either: its savings are tiny against fixed costs, and its flagship changeover gate does not engage.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | Critical | still-open | Residue never written at spray completion; changeover gate dead in normal play. |
| F-02 | High | NEW | `unclean_override` advertised by schema but ignored; only `uncleanOverride` accepted. |
| F-03 | High | NEW | Pollinator notice and storage-efficacy decay are display-only, no settlement effect. |
| F-04 | High | NEW | Standard label checks price but never block; omitted context makes BUFFER/PHI/REI unrecorded and PLANT_BACK spurious. |
| F-05 | High | NEW | Same-mode resistance not modeled in standard ruleset; `RESISTANCE_SAME_MODE_TRIP` only in realism/projection. |
| F-06 | Medium | NEW | `rateLPerAc` alias ignored by handler; catalog "label rate" 1.5 L/ac conflicts with label max 2.5 L/ac. |
| F-07 | Medium | NEW | Contamination is field-keyed and survives cleanout; debit lands on later sprays, not the override pass. |
| F-08 | Medium | NEW | Hygiene seam exists only after `register`; other actions return `NOT_FOUND` with no enabling hint; arbitrary machine ids accepted. |
| F-09 | Medium | NEW | `fungicide-blight` catalog SKU missing from `PRODUCT_MODE`; cannot be stored, residue mode undecidable. |
| F-10 | High | still-open | No profitable hygiene year; no hygiene profit lever or NAV credit. |
| F-11 | Medium | NEW | Hygiene/notice actions have no community-standing effect; drift depends only on weather and setup. |
| F-12 | Medium | FIXED | `manage_sprayer clean` no longer throws in `snapshot()`; verified on current code and seed 1. |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) - sprayer/load/residue visibility, observation alerts, forecast and label-relevant reads.
- [stage-2-registration-and-loads.md](stage-2-registration-and-loads.md) - `manage_sprayer register`/`inventory`, mode-of-action classes, ordering chemistry into inventory.
- [stage-3-changeover.md](stage-3-changeover.md) - uncleaned-changeover detection, priced cleanout, spray-gate enforcement, overrides, contamination debit.
- [stage-4-rinsate.md](stage-4-rinsate.md) - legal/illegal disposal paths, costs, seeded detection risk and fines.
- [stage-5-pollinators-and-storage.md](stage-5-pollinators-and-storage.md) - beekeeper notices and pesticide storage expiry/efficacy.
- [stage-6-label-gates.md](stage-6-label-gates.md) - rate, crop, stage, drift, buffer, wind, REI, resistance, and efficacy debits.
- [stage-7-standing.md](stage-7-standing.md) - drift complaints, neighbour standing, clean vs dirty applications.
- [stage-8-profit.md](stage-8-profit.md) - fixed-seed 365-day economics, fines, and whether hygiene pays.
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with exact file/symbol fixes.

## Severity legend

- **Critical** - the documented core mechanic of the persona cannot engage through the public dispatcher.
- **High** - a core persona action is ineffective, mis-signalled, or cannot make its strategy viable.
- **Medium** - degraded information, recoverability, or comparability; a workaround may exist.
- **FIXED** - a formerly broken path verified resolved on current code/seed 1.
- **NEW** - surfaced by this v3 audit.
- **still-open** - known from prior cross-persona docs and confirmed still broken here.
