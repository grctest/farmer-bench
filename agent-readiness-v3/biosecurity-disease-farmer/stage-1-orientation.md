# Stage 1 — Orientation

**Intended behavior.** The containment officer must see what is already contained before acting. `lat.md/livestock-systems#Disease and health` says `herdQuarantined` blocks movement and individual/cohort detail adds `saleGateForHerd`; `lat.md/livestock-systems#Movement, processing, and reportables` adds standstill orders and `lat.md/livestock#Herds` says `get_herd_status` publishes ledger-derived herd status. `lat.md/tools#Observations` promises a compact `buildObservation` view that exposes farm truth, and `lat.md/simulation#Phase clock` fixes the four-phase clock.

**What works now.**

- `get_herd_status` publishes per-herd `standstill` from `src/farmbench/engine/livestock-reportable.ts#standstillStatus` — the seed-1 probe on the opening H-001 returned `active: false, pathogen: null, daysRemaining: 0, reportable: false, movementBlocked: false`, and after a report returned `active: true, pathogen: 'foot_and_mouth', daysRemaining: 30, reportable: true, movementBlocked: true` (`src/farmbench/tools/registry/foundation.ts:180`).
- `buildObservation` publishes a per-herd `disease` block with `pathogen`, `severity`, and `quarantined` (`src/farmbench/engine/observe.ts:260-264`, `:817-825`) only for herds with disease, treatments, or care-due reasons, plus a high-severity attrition alert for any diseased herd (`:1833-1841`). The alert explicitly names `get_herd_status` as the enabling tool.
- Night disease advance emits a `HERD_INFECTION` notice with the pathogen and quarantines the herd (`src/farmbench/engine/livestock-tick.ts:497-505`).
- `get_livestock_movements` reports premises, movement records, certificates, and standstill (`src/farmbench/tools/registry/foundation.ts:437-440`, `:176-180`), so certificate history is readable.

**What is broken or missing now.**

- `buildObservation` does **not** include standstill `daysRemaining`, `reportable`, or certificate blocks; only the boolean `disease.quarantined` is present, and the attrition alert never mentions a standstill or enabling read tool (`src/farmbench/engine/observe.ts:260-264`, `:1833-1841`, BIOS-6). An agent that reads only the observation cannot tell a 30-day notifiable standstill from an ordinary 14-day quarantine, nor that `get_livestock_movements` exists for certificate history.
- The standstill block is only meaningful when `herd.disease.quarantined === true`; `src/farmbench/engine/livestock-reportable.ts#standstillStatus` returns `reportable: false` for a natural `respiratory`/`enteric` infection even while `movementBlocked: true`. Orientation therefore shows a quarantine with no notifiable label and no indemnity path (BIOS-2).
- The opening observation lists only generic opportunities (`plant_field`, `send_to_processing`, `manage_livestock`) and no containment hint; the prompt cheat sheet reduces `manage_livestock` to `['action', 'herd_id']` (`src/farmbench/providers/prompt.ts:128`, BIOS-5).

**Exact fixes.**

1. Extend `HerdCareObservation` in `src/farmbench/engine/observe.ts:260-264` with `standstillDaysRemaining`, `standstillReportable`, and `certificateBlocks`, populated from `standstillStatus(herd)` and `movementReport(herd)`, and add a high-severity alert naming `get_herd_status`/`get_livestock_movements` when a standstill or certificate block is active (`:1833-1841`).
2. Give natural pathogens an explicit notifiable classification in `src/farmbench/engine/livestock-reportable.ts` so `standstillStatus` can distinguish "reportable outbreak" from "endemic quarantine" (BIOS-2).
3. Advertise the containment read tools and arguments in `src/farmbench/providers/prompt.ts#coreToolArguments` (`CORE_TOOL_ARGUMENTS`) and in the `manage_livestock` tool description (`src/farmbench/tools/livestock/livestock.ts:16-18`).
