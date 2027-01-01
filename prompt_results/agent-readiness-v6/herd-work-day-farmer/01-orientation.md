# 01 — Orientation

**Post-remediation status (2026-12-31): Fully functional.** HWD-03 and HWD-08
are implemented and verified.

**Pre-remediation snapshot (2026-12-29): Partially functional.** The orientation reads exist and disclose
sessions, drench resistance, fridge temperature/excursions, vaccine efficacy,
weights, condition and drench history. `manage_herd_work action=status` names
the next session (with `enablingTool: 'manage_herd_work'`) when one is booked,
but names **no ticking/enabling tool at all when nothing is booked** (HWD-08).
The cold-chain read is disclosed correctly but the underlying efficacy has no
recovery path (HWD-03).

Evidence snapshot: 2026-12-29, source-only. No runtime probe.

## Trace

| Trace field | Detail | Evidence |
|---|---|---|
| Public tool / action | `manage_herd_work` (order 116.1), `domain: 'livestock'`, phase `'M/A/E'`, actions `schedule|weigh|trim|hoof_trim|drench|status` → `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` | `source-verified` |
| Registration / visibility | One entry only; `LIVESTOCK_ONLY_TOOLS` in `tools/registry.ts` hides it until `hasDomain(state,'livestock')`; the opening farm carries `H-001` so it is admitted. Provider-visible through `providerVisibleTools()` / `exportToolSchemas()` | `source-verified` |
| Schema | Hand-written closed `inputSchema` (`action` enum, `verb`, `herdId`/`herd_id`, `kind` enum, `task`, `day` 1..365, `sessionId`/`session_id`, `product`/`product_id`, `operatorId`/`operator_id`, `fecEpg`, `daysSinceFec`, `skill`, `dry_run`); `withDeclaredRequiredArgs` adds the conditional `schedule`→`herdId`+`kind` and `weigh|trim|drench`→`sessionId` (and `drench`→`product`) clauses | `source-verified` |
| Handler (status) | inline `case 'status'` in `tools/registry/herd-work.ts`: returns all `sessions`, the earliest incomplete `nextSession` (with `enablingTool: 'manage_herd_work'`), `drenchResistance`, `lastDrenchProduct`, `fridgeTempC`, `fridgeExcursions`, `vaccineEfficacy(state)`, and alert ids | `source-verified` |
| Engine read helper | `herdWorkFor(state)` (`engine/herd-work.ts`) returns the optional seam, or an empty neutral shape (`sessions: []`, `fridgeTempC: 4`, `fridgeExcursions: 0`); pure read, no mutation | `source-verified` |
| `get_herd_status` | `tools/registry/foundation.ts#herdStatus`: per herd `drench: { resistance, lastProduct }`, `fridge: { tempC, excursions }`, `avgWeightKg` (with `weightEstimated`), `bcsTrend`, `reserves`, withdrawal/care status | `source-verified` |
| `get_welfare_report` | `tools/registry/animal-care.ts` (order 91): `herdWelfare(state, herd)` plus `careDutyCoverage`; tracked herds add `bcsTrend(herd.conditionScoreHistory)` | `source-verified` |
| `track_condition` | `tools/registry/animal-care.ts` (order 91.5), phase `M/A/E`, `available: state.livestock.length > 0`: `mode=start` seeds a 1-entry score buffer from `conditionScore` or `conditionScoreFromHealth(healthPct)`, `mode=stop` deletes the history, returns the current trend | `source-verified` |
| Observation slice | `buildObservation` (`observe.ts`) publishes `herdWork: { sessions (≤24), fridgeTempC, fridgeExcursions, vaccineEfficacy, drenchResistance (≤64), enablingTool: 'manage_herd_work' }` and `vaccineEfficacy` on the context | `source-verified` |
| Observation alerts | `buildObservationTail` spreads `herdWorkAlerts(state)`: due sessions (`kind: 'event'`, `enablingTool: 'manage_herd_work'`, `deadlineDay` as day-of-year) and the fridge excursion alert (`severity: 'high'`) | `source-verified` |
| Named deadlines | `observe-alerts.ts#namedDeadlines` pushes every incomplete session inside `NAMED_DEADLINE_HORIZON_DAYS` as `kind: 'herd_work'` with `enablingTool: 'manage_herd_work'` | `source-verified` |
| Persisted state | `extendedSystems.herdWork` (optional): `sessions[]`, `drenchResistance{}`, `lastDrenchProduct{}`, `directChores{}`, `fridgeTempC`, `fridgeExcursions` | `source-verified` |
| Invariants | `assertHerdWorkState` (registered in `invariants.ts`, runs inside `assertStateInvariants`): ≤24 sessions, unique ids, allowed kinds, `costCents ≥ 0`, `scheduledDay` 1..365, `completedPhaseKey` implies `complete`, session `workOrderId` must resolve to a `herd_work` order, bounded direct-chore usage, `fridgeTempC` 0..40, `fridgeExcursions ≥ 0`, resistance 0..1 | `source-verified` |

## What a status read tells the agent

- **When something is booked:** the earliest incomplete session with its id,
  kind, herd, `scheduledYearIndex`/`scheduledDay` and `enablingTool`.
- **When nothing is booked:** `nextSession: null` and no top-level enabling
  field — the agent is not told to call `manage_herd_work action=schedule`, and a
  drench with no FEC is not redirected to `run_herd_diagnostic` from `status`
  (it is redirected only after a drench call fails with `PRECONDITION_FAILED`,
  HWD-08).
- **Cold chain:** `fridgeTempC`, `fridgeExcursions`, `vaccineEfficacy` are all
  disclosed; the excursion counter is one-way (HWD-03).

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Exactly one registry entry | Yes — order 116.1 | `source-verified` |
| Provider-visible & exported | Yes | `source-verified` |
| Reachable on the opening farm | Yes — `H-001` gives the livestock domain; phase `M/A/E` | `source-verified` |
| Reads sessions / resistance / fridge / efficacy / weight / condition | Yes, across `status`, `get_herd_status`, `get_welfare_report`, observation | `source-verified` |
| Status names the next session | Yes, with `enablingTool` | `source-verified` |
| Status names an enabling tool when nothing booked | No (HWD-08) | `source-verified` |
| Observation carries herd-work alerts + deadlines | Yes | `source-verified` |
| Cold-chain state recoverable | No — one-way counter (HWD-03) | `source-verified` |
| Runtime path exercised | Not probed | — |

## Findings

HWD-03 (Medium), HWD-08 (Low).
