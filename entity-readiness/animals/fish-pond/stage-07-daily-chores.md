# Stage 7 — Daily chores: best and worst care

**Stage verdict: Partially functional.** Care charges cash, bumps persisted health and stamps the care ledger on the pond, but it is not a `CARE_TASK_SPECS` task, binds no worker capacity, scales cost by acres rather than the published flat 500¢, and is advertised under a tool name that does not exist.

## Evidence matrix

| Gate | Status | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Partial | Registered tool is `manage_fish_pond`; `CARE_TASK_SPECS` has no pond task; prompt-facing cheat sheet and a health alert say `care_for_fish_pond` | `crop-animal-expansion.ts:570-594`; `src/farmbench/engine/care.ts:48+`; `providers/prompt.ts:194`; `observe-alerts.ts:1143` |
| Reachable | Pass | Tool accepts `pondId`, works on any stocked pond, no crew prerequisite | `crop-animal-expansion.ts:579-584`; `animal-enterprises.ts:685-689` |
| Executed | Pass (cash/state) / Fail (capacity) | Ledger `feed` debit / `cash` credit, health +10, care day stamp; no work order or worker hours | `animal-enterprises.ts:690-737` |
| Effective | Partial | Health bump feeds nightly `caredRecently` +3 and harvest grade; no feed or water state is touched | `:366-372`, `:614` |
| Observable & recoverable | Pass | `POND_CARE_DUE`/`POND_HEALTH_ALERT` notices and a `POND_CARE` notice on success; care can be re-called daily | `:392-405`, `:701-727` |
| Settled & durable | Pass | `finance.cashCents` re-derived from ledger; care stamp persists in `FishPondState` | `:697-716`, `:728-735` |
| Repeatable & economical | Fail | Cost is `500 * max(1, acres)` not the published 500¢; skipping care has no explicit blocked/paid-and-forgotten guard | `:696` |

## Full trace

- **Public tool / exact schema.** `manage_fish_pond` generated schema `["action","pondId"]` + common keys; domain `livestock`, phase `M/A/E`, no `inputSchema` override, no `dry_run`. The advertised `care_for_fish_pond` appears only in `providers/prompt.ts#EXPANSION_TOOL_NAMES:194` and an alert message — no registry entry exists (grep of tool registry confirms). `registry.ts:380-441`.
- **Registration / availability predicate.** Single `manage_fish_pond` entry at order 152.6; no `available`/`prerequisite`; always phase-available. Same tool family as stage 6; no duplicate.
- **Handler.** `crop-animal-expansion.ts:579-591` → `animal-enterprises.ts#careForFishPond:680-738`.
- **Engine mutation.** Guards `UNKNOWN_ID`, `POND_NOT_STOCKED`; `cared = {...pond, healthPct: min(100, health+10), lastCareYearIndex, lastCareDay}` (`:690-695`); `costCents = round(POND_CARE_COST_CENTS * max(1, acres)) = 500 × acres` (`:696`); ledger `feed` debit / `cash` credit (`:697-700`); `POND_CARE` notice (`:701-727`); pond replaced (`:728-735`). No `workOrders` entry, no `labour` hours, no `operator` gate.
- **Scheduler / Night caller.** None for care; the nightly benefit is indirect through `caredRecently` in `advanceAquacultureNight:366-372`, wired via `systems.ts#createAquacultureSystem:114-124`.
- **Persisted state + invariants.** Care stamps at `animal-enterprises.ts:160-161`; `assertExpansionState` does not validate care stamps (`invariants-extra.ts:164-178`). Health clamp is enforced only in the Night path.
- **Observation / alert.** `POND_CARE_DUE` when `clock.day - lastCareDay > 3` (`:394-404`); health alert message uses the phantom `care_for_fish_pond` name (`observe-alerts.ts:1143`) while `salesAlertEnablingTool` correctly maps to `manage_fish_pond` (`:1568-1571`). `EXPANSION_TOOL_NAMES` keeps the phantom name in the prompt tool-ranking set (`providers/prompt.ts:182-195,282`).
- **Ledger / NAV settlement.** Posting to `feed` and `cash` (`:697-700`) is single-writer and reconciles; no capacity cost is posted, so care is cash-only labour. Scoring sees the cash outflow and no separate care asset.
- **Exact source symbols / evidence class.** `source-verified`: `animal-enterprises.ts#careForFishPond:680-738`, `#POND_CARE_COST_CENTS:82`; `crop-animal-expansion.ts:570-594`; `care.ts#CARE_TASK_SPECS:48+`; `providers/prompt.ts:181-195`; `observe-alerts.ts:1125-1146,1562-1572`. `committed-artifact`: `lat.md/community-welfare.md#Animal care` describes `CARE_TASK_SPECS` as herd-only; `lat.md/tool-catalog.md` lists pond tools under crop/animal expansion. `runtime-probed: none`.

## Stage-specific findings

- **FP-08 (Medium)** — add a pond task to `CARE_TASK_SPECS`, bind a qualified worker/capacity, reconcile the flat 500¢ price, and correct both phantom `care_for_fish_pond` references to `manage_fish_pond`.
