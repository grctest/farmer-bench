# Stage 6 — Emergencies (`set_labour_reserve`, `resolve_night_emergency`)

**Goal:** expose `onCallHead`/`bondCents` and the published emergency kinds, hours, wage and loss outcomes; verify the M/A/E phase contract, whether any Night system calls the resolver, bond accounting, caller-trusted wage/hours, and worker-reassignment alternatives with urgency premiums.

**Stage status: Partially functional (source-verified).** The tool surface and the Night trigger exist (H-01 resolution is real: `resolvePersistedNightEmergencies` runs in `runNightDomainPasses`). But the Night path does **not** settle what it resolves: it writes the reduced bond and a notice, discards `costCents`/`lossCents`/stock/product/repair outcomes, ignores the stored on-call wage, and uses a different notice id from the tool path, so the same emergency can be resolved twice (F-02, High). The emergency schedule is also not published before a call (F-04, Medium).

## Public surface

| Item | Value |
|---|---|
| Tools / actions | `set_labour_reserve` (action `reserve`, order 49.6), `resolve_night_emergency` (action `emergency`, order 49.7) |
| Domain / phase | `labor` / `M/A/E` — **not** callable at Night |
| Engine | `setLabourReserve` (`labour-management.ts:199`), `reserveDrawCostCents` (`:224`), `resolveNightEmergency` (`:268`), `NIGHT_EMERGENCY_KINDS` (`:181`), `NIGHT_EMERGENCY_HOURS` (`:190`) |
| Night caller | `resolvePersistedNightEmergencies` (`labor-system.ts:495`) inside `runNightDomainPasses` (`:551`) |
| Related helpers | `unattendedLossCoverFactor` (`task-assignments.ts:251`), `workerAvailable` (`labor.ts:518`), `reserveHoursForState` (`workforce.ts:1058`) |

## End-to-end trace

| Gate | Trace | Exact symbol | Class |
|---|---|---|---|
| Exposed (reserve) | single entry; schema admits `onCallHead`/`on_call_head`, `bondCents`/`bond_cents` | `labor.ts:1558-1640` | source-verified |
| Reserve validation | `onCallHead` int `0..10`; `bondCents` safe int ≥ 0; roster cannot exceed employed hands (`enablingTool: hire_worker`); `bondCents > cash` → `INSUFFICIENT_FUNDS`; no cash is moved or escrowed — the bond is a soft cap | `labor.ts:1575-1625`; `labour-management.ts:199-222` | source-verified |
| Reserve capacity claim | each on-call head reserves 2 crew-hours (`RESERVE_HOURS_PER_ON_CALL_HEAD`), published in `set_labour_reserve.data.reserveHours` and `get_action_capacity` | `workforce.ts:1053-1075`; `labor.ts:1633` | source-verified |
| Exposed (emergency tool) | single entry; `kind` validated against the 3 published kinds; `wageCentsPerHour`/`hoursNeeded` read and **discarded** with `ignoredArgs`; wage from `onCallWageCents` (max employed wage, 2,000c fallback); hours from `NIGHT_EMERGENCY_HOURS` | `labor.ts:1642-1690`; `onCallWageCents` (`labor.ts:114`) | source-verified |
| Tool covered path | posts `labor`/`cash` for `costCents = round(hours × wage × 1.5)`, sets `bondCents = bondCents - costCents`, notice `NIGHT_EMERGENCY_COVERED` | `labor.ts:1691-1730`; `reserveDrawCostCents` (`labour-management.ts:224`) | source-verified |
| Tool uncovered path | applies real losses: `night_calving` removes head + posts livestock write-off (factored by same-day `night_check`/`lambing_watch` cover), `cooler_failure` dumps milk and posts a `losses` entry, `burst_pipe` posts a 65,000c `repairs`/`cash` bill | `labor.ts:1735-1870`; `BURST_PIPE_REPAIR_COST_CENTS` (`water-rights.ts:1041`) | source-verified |
| M/A/E contract | both tools are `M/A/E`; at Night neither is offered | `isToolAvailableInPhase` (`registry-types.ts:152`) | source-verified |
| Night trigger | `resolvePersistedNightEmergencies` runs at the end of `runNightDomainPasses`; triggers on an active `burst_pipe` field or `cooler_failure` event **only when `state.labourReserve !== undefined`** | `labor-system.ts:495-546, 589` | source-verified |
| Night settlement | **writes only** `labourReserve.bondCents = outcome.bondAfterCents` and a notice; discards `costCents`, `lossCents`, `stockLostHead`, `productLostUnits`, `repairBillCents`; draws with the resolver's default wage 2,000c instead of `onCallWageCents` | `labor-system.ts:518-546`; `labour-management.ts:274` | source-verified (F-02) |
| Duplicate resolution | the Night notice id is `NOTICE-NIGHT-EMERGENCY-<kind>-<year>-<day>`; the tool's is `NOTICE-EMERGENCY-<year>-<day>-<kind>`, and the tool does not check the Night once-key — the same emergency can be resolved again next morning | `labor-system.ts:516`; `labor.ts:1719,1763` | source-verified (F-02) |
| Observation | `get_observation.v6.labourReserveView.{onCallHead, bondCents, lastDraw, configured, enablingTool}` | `labourReserveObservation` (`observe-alerts.ts:5550`) | source-verified |
| Schedule visibility | no read tool publishes the kind list, per-kind hours, on-call wage or draw cost; these appear only in a `resolve_night_emergency` response | — | source-verified (F-04) |
| Worker reassignment alternatives | `assign_task` supports `night_check`/`lambing_watch` (1.25× night pay premium, −2 morale, same-day `unattendedLossCoverFactor` halving); `delegate_work_order` reassigns a queued/proposed work order — no urgency premium term exists there | `task-assignments.ts:63,71,251,1125`; `delegate_work_order` (`registry/delegation.ts:279`) | source-verified |
| Invariants | `assertLabourReserveSeam` checks only integer/non-negative `onCallHead`/`bondCents` (no cross-check against cash or employed hands) | `invariants-foundation.ts:726-736` | source-verified |
| Ledger / NAV settlement | covered tool path debits `labor`/credits `cash`; uncovered losses debit `losses`/`livestock_sales`, `repairs`/`cash`; `labourReserve.bondCents` is neither an asset nor a liability in `scoring.ts` (soft cap, not an escrow) | `labor.ts:1691-1870`; `scoring.ts` | source-verified |

## Notes

- `triggered` covers `burst_pipe` and `cooler_failure`; `night_calving` has no Night caller (it can only be resolved through the M/A/E tool). This is consistent with the comment and the prompt's H-01 note.
- Because the Night caller discards the outcome, an uncovered burst pipe still leaves the pipe to be repaired later by the agent (an actual cash cost then), but the "uncovered emergency costs stock/product/repair" advertised in the tool is not charged from this path.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| Reserve / emergency tools exposed once, `M/A/E` | pass | source-verified |
| Roster cap vs employed hands, bond cap vs cash | pass | source-verified |
| Caller wage/hours ignored and echoed | pass | source-verified |
| Tool covered path posts overtime and reduces bond | pass | source-verified |
| Tool uncovered path applies real losses | pass | source-verified |
| A Night system calls the resolver | pass (H-01 resolved) | source-verified |
| Night path settles its outcome (ledger / losses) | **fail (F-02)** | source-verified |
| Night path uses the state-derived on-call wage | **fail (F-02)** | source-verified |
| One resolution per emergency per day across both paths | **fail (F-02)** | source-verified |
| Emergency schedule visible before a call | **fail (F-04)** | source-verified |
| Runtime probe | not run | — |

## Post-remediation status (2026-12-31)

F-02 and F-04 are implemented and verified. `settleNightEmergency` in `src/farmbench/engine/labour-emergency.ts` is now the single settlement authority used by both the Night pass and `resolve_night_emergency`: it prices the state on-call wage, posts covered `labor`/`cash` overtime, applies the published uncovered losses, and shares the `NOTICE-NIGHT-EMERGENCY-<kind>-<year>-<day>` once-key (a repeat daytime call returns `ALREADY_RESOLVED`). The reserve observation and `set_labour_reserve` response publish the emergency schedule and bond coverage. The pre-remediation F-02/F-04 rows above are historical; current checks: pass. Regression: `tests/unit/agent-readiness-v6-seasonal-hiring-farmer.test.ts` F-02 and F-04.
