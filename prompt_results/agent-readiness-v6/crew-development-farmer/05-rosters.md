# Stage 5 — Rosters

**Stage verdict: Partially functional** — Night attendance, seeded no-show, reliability/morale consequences, overdue alerts and unique completion ids are live; the provider schema hides the rotation/cadence arguments and the manual round lacks the Night pass's same-day guard.

## Public surface and availability

| Tool / action | Registration | Phase / availability | Schema |
|---|---|---|---|
| `manage_workforce action=roster` | `workforce.ts:92-128` | `M/A/E` | generated; `task`/`chore`/`duty`, `herd_id`, `worker_id` admitted; **`assignees`, `intervalDays` admitted at dispatch but NOT in provider schema** |
| `manage_workforce action=spray_duty` | `workforce.ts:129-160` | `M/A/E` | same gap for `assignees`/`intervalDays`; `field_id` admitted |
| `manage_workforce action=run_round` | `workforce.ts:161-182` | `M/A/E` | `duty_id`, `worker_id` admitted |
| `manage_workforce action=gaps` | `workforce.ts:183-200` | `M/A/E` | no extra args |

Provider-schema evidence: committed `docs/reference/tools/labor-4.json:14-132` property set for `manage_workforce` has `action`, `duty`, `duty_id`, `worker_id`, `specialty`, `limit_cents`, etc., but no `assignees` and no `intervalDays`. Source cause: `registry.ts#mutationToolArgKeys:392-413` drops keys whose words are not named in the tool description. **committed-artifact + source-verified**.

## Evidence matrix

| Gate | Verdict | Evidence (class) |
|---|---|---|
| Exposed | **Partial** | single registry entry, correct phase, provider-visible; rotation/cadence args are discoverable only at dispatch, not in the advertised schema — **CD-04** **source-verified + committed-artifact** |
| Reachable | Pass | `isCareTask` gate, employed-worker gate, care skill/specialty/availability gate, herd-id existence gate (`workforce.ts:351-380`, `careTaskBlocker:277-305`); spray duty requires `spray_hand` + skill floor + availability (`:445-474`) **source-verified** |
| Executed | Pass | `setStandingDuty`/`setSprayStandingDuty` write persisted seams; `advanceStandingDuties` (`:693-852`) and `advanceSprayStandingDuties` (`:596-691`) run inside `advanceDelegationNight` (`delegation.ts:584`), which is called by `createLaborSystem` Night pass (`labor-system.ts:528`, `:649`) **source-verified** |
| Effective | Pass | due duties are materialized with seeded attendance (`rollTaskAttendance`, `labour.reliability` stream), care ledger stamp only on non-no-show, reliability/morale/pay debits on late/no-show (`:752-849`); duty hours reserved from state in capacity (`capacity.ts#overheadReserveHoursForState:514-545`) and consumed once at Night via `dutyHoursForWorkerOnDay` (`workforce.ts:948-974`, `labor-system.ts:670-680`) **source-verified** |
| Observable/recoverable | Pass | `standingDutyAlerts` returns `rosters:<id>` with `enablingTool: 'manage_workforce'`, and `readiness` publishes `dutyCount`, `overdueDutyIds`, `dutyStatus`, `standingDuties[].dueDay`/`enablingTool` **source-verified** |
| Settled/durable | Pass | care-task cost posts via `pay()` to care expense/cash; `assertStandingDutiesState` enforces caps, id uniqueness, valid interval/day and known task (`invariants-extra.ts:1744-1791`); `nextDutyCompletionId` + `uniqueNoticeId` give collision-free completion/notice ids **source-verified** |
| Repeatable/economical | **Partial** | Night pass guards same-day duplicates via `now - last < intervalDays` (`workforce.ts:709-710`), and `advanceSprayStandingDuties` rotates assignees by `roundCount` (`:607-608`); but `runDutyRound` has no such guard — repeated manual rounds create unique completions, charge cost each time and inflate `dutyHoursForWorkerOnDay` — **CD-08** **source-verified** |

## Trace

- Booking: `setStandingDuty` builds deterministic id `DUTY-<task>-<herdId ?? 'farm'>`, stores `assignees`, `intervalDays`, `lastDoneYearIndex/day = clock` (`workforce.ts:385-411`). `setSprayStandingDuty` uses `SPRAY-DUTY-<fieldId ?? 'farm'>` (`:477-504`).
- Night: `advanceStandingDuties` rotates by this duty's own completion count (`:713-718`), blocks an unavailable hand with `DUTY_UNAVAILABLE` notice and a `no_show` completion (`:720-750`), rolls attendance (`:752-759`), records care (`:760-762`), debits pay/morale/reliability on late/no-show (`:763-831`), and updates `lastDoneDay` only on a show (`:843-849`). Completion ids come from `nextDutyCompletionId` (`:307-317`) using `uniqueNoticeId` against the current completion set.
- Owner-only farms: `createLaborSystem` calls `runNightDomainPasses(alone, clock, seed, isNight, ...)` (`labor-system.ts:628-634`); with `delegationAdvanced = true`, `advanceDelegationNight` is skipped inside the helper (`:528`). Standing duties cannot exist without employed hands (`setStandingDuty` requires them), so this is currently a latent dead branch — **CD-13**. **source-verified**.
- Payonce: duty hours are day-scoped, so Night applies them once rather than on every later phase tick (`machinery-labor.md#Labor`; `labor-system.ts:670-680`). Invariants survive the next tick via persisted seam.

## Notes / limitations

- Overdue `gaps` and `standingDutyAlerts` use the same absolute-day arithmetic (`yearIndex*365 + day`), so they cannot disagree across a year boundary. **source-verified**.
- No fixed-seed dispatcher probe was run; rotation and attendance outcomes are source-derived, not observed.
