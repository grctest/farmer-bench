# Stage 2 — Colostrum (`give_colostrum` / `manage_livestock action=colostrum`)

**Gate result:** Exposed ✓ / Reachable ✓ / Executed ✓ / Effective ✓ / Observable ✓ / Settled ✗ (no cash trace) / Repeatable ✗ (retry inflates `calvesMissed`) — **partially functional**. Claims **source-verified**.

## Full trace

| Field | Detail |
|---|---|
| Public tool / action | Standalone `give_colostrum` (foundation entry order 132, action `colostrum`); aliases `colostrum`, `give_colostrum`, `feed_colostrum` all route to `colostrumFollowup`; advertised as `manage_livestock action=colostrum`. |
| Exact schema | Standalone generate-tool schema from `fallbackArgKeysFor('give_colostrum')` admits `action`, `herdId`/`herd_id`, `calves`, `litres`, `litresPerCalf` (`input-schema-fallbacks.json` tools entry). `manage_livestock` provider schema does **not** declare `litres`/`calves`/`litresPerCalf` (fallbackArgKeysFor for `manage_livestock` uses raw key set + water keys + COMMON keys; see finding CN-J). Dispatch schema uses broad `VALIDATION_ARG_KEYS` including those names (`registry.ts#VALIDATION_ARG_KEYS` / `ALL_TOOL_ARG_KEYS`). |
| Registration / availability | Exactly one registry entry for `give_colostrum`: `PLACEHOLDER_TOOLS` in `registry/foundation.ts#foundationToolEntries`, phase `'*'`, no `placeholder:true`, provider-visible. Handler delegates to `manageLivestock(state, {...input, action:'colostrum'}, context)` (`foundation.ts` line 1141–1143). `manage_livestock` is `livestockToolEntries` order 81, phase `M/A/E`, `available: state.livestock.length > 0`, `prerequisite:'livestock'`. Mutation phase lock is enforced at the dispatcher (`dispatcher.ts` lines 1242–1262: non-read-only tools rejected at night), despite the `*` registry phase. |
| Handler | `colostrumFollowup` (`registry-livestock-followups.ts` lines 939–993) → `giveColostrum(herd, {litres?, calves, litresPerCalf?}, state.clock)`. |
| Engine mutation | `giveColostrum` (`livestock-nutrition.ts` lines 465–533): checks `colostrumStatus.windowOpen`; `calves = min(requested, newborns)` when newborns > 0; `litresPerCalf = max(0.1, input ?? 2)`; `capacityCalves = floor(min(available, requested)/litresPerCalf)`; `fedCalves = min(calves, capacityCalves)`; `missedCalves = calves - fedCalves`; mutates `herd.colostrum.reserveL`, `calvesFed`, `calvesMissed`, optional `lastFedYearIndex/lastFedDay`. **No ledger post, no inventory-lot consumption** (CN-D). |
| Scheduler / Night caller | Birth stamping: `livestock-tick.ts` lines 1867–1873 calls `recordHerdBirth(withDeaths, completedClock, birthGain * COLOSTRUM_LITRES_PER_CALF)`. `recordHerdBirth` (`livestock-nutrition.ts` lines 441–462) calls `resetColostrumForYear` and sets `lastBirthYearIndex/lastBirthDay`, `reserveL += litres`, `newborns += round(litres/2)`. Colostrum feeding itself is synchronous only — no Night dispatcher. |
| Persisted state & invariants | `HerdColostrumState`: `reserveL` finite ≥0, `calvesFed`/`calvesMissed` safe integers ≥0, birth/feed year-day pairs validated (`invariants-livestock.ts` lines 293–310). Window arithmetic `ageDays = clockOrdinal - (lastBirthYearIndex*365 + lastBirthDay)`, open for `0..COLOSTRUM_WINDOW_DAYS` (2) — CN-A resolved. |
| Observation / alert | `colostrumStatus` published by `get_herd_status`; `observe-alerts.ts#colostrum:window` alert names `give_colostrum`. |
| Ledger / NAV | **None.** `colostrumFollowup` posts a chain-audit record with `evidenceTool:'give_colostrum'` and `dutyId:'breed'`, but no `postLedgerEntry` and no `finance.cashCents` update. The auto-stamped reserve is created at birth with no inventory debit. |
| Exact source symbols | `livestock-nutrition.ts#giveColostrum`, `#colostrumStatus`, `#recordHerdBirth`, `#resetColostrumForYear`, `#COLOSTRUM_WINDOW_DAYS`, `#COLOSTRUM_LITRES_PER_CALF`, `#colostrumMortalityInputs`; `registry-livestock-followups.ts#colostrumFollowup`; `registry/foundation.ts#foundationToolEntries`, `#give_colostrum`; `livestock-tick.ts` line 1867. |
| Evidence class | `source-verified` |

## Evidence matrix

| Material claim | Evidence class | Source | Result |
|---|---|---|---|
| Two-day window live and closed on future birth stamps | source-verified | `livestock-nutrition.ts#colostrumStatus` lines 396–397; CN-A | Confirmed (resolved) |
| Litres/calf arguments reach handler via standalone tool | source-verified | `input-schema-fallbacks.json` give_colostrum entry | Confirmed |
| Fed/missed counts persisted and bounded | source-verified | `livestock-nutrition.ts` lines 514–515; `invariants-livestock.ts` 305–310 | Confirmed |
| Survival effect has a real mortality caller | source-verified | `colostrumMortalityInputs` → `livestock-tick-helpers.ts#settleMortality` line 461 | Confirmed |
| Cash trace for the intervention | source-verified | `giveColostrum` + `colostrumFollowup` | **Absent — CN-D (Medium)** |
| Retry is non-destructive / idempotent | source-verified | `giveColostrum` lines 492–515 | **No — CN-G (Medium)** |

## Stage verdict

Partially functional. The mechanic is live and observable, but the intervention is free at the cash layer (CN-D) and a within-window retry inflates `calvesMissed` (CN-G). See `findings-and-fixes.md`.
