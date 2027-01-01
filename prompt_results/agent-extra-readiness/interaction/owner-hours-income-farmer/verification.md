# Verification

> Note (2026-12-31): the audit-time probe table below is a pre-fix snapshot (e.g. the "20 units, no ownerHours → OK" row). The F1/F2 rows are superseded by the "Implementation re-verification (2026-12-31)" section at the end of this file.

Verification date: 2026-12-29. Current `src/` and `lat.md/` tree.

## Scenario

- Seed: `1` (fixed).
- Ruleset: `realism_v1` (resolved via `resolveRunConfig`), difficulty `standard`, observability `full`.
- Opening scenario: default (`createRun({ seed: '1' })`), spatial cell 1 m / zones / grid enabled, individual livestock detail.
- Declared horizon: 365 days; probes executed on day-1 and day-10 clock states via the public dispatcher (`createRun` → `createSession` → `invokeTool`).
- Probe scripts lived in `/tmp` only; no repository files were mutated.

## Limitations

- A full 365-day live dispatcher re-run was not performed in this environment (a simulated day costs ≳10 s). Year-scale behavior is supported by the committed reference artifact `docs/reference/scripted-year-baseline.json` (seed-1 365-day attempt: outcome `completed`, profit `-23_045_970` cents, terminal NAV `12_064_668` cents; seed-1 `custom_hire` mechanic scenario: `record_ancillary_income` → `OK`, `ledgerBalanced: true`, `targetValueFlowCents: 6000`). Note the artifact's `ruleset` label is the legacy `standard` string.
- No live model provider was invoked; no operator-authorised probe recording was created.
- Runtime probes manipulates crafted state (completed work order, seeded `programsState.applications`, seeded prior season income) to reach the gate boundaries; they do not represent an end-to-end farm year.

## Runtime probes executed (seed 1)

| Probe | Observed |
|---|---|
| Provider visibility | `get_owner_status` and `record_ancillary_income` in `providerVisibleTools()`; `record_ancillary_income` in `toolsForPhase('morning')`, absent from `toolsForPhase('night')` |
| `get_owner_status` | `OK`, keys `score, band, slipRate, restDayRecommended, hoursWorked, fatigue, stress, sleepDebt` (0 hours, good) |
| Wage 4h × 2000, morning | `OK`; gross 8000, recorded 6000, capped 2000, cash +6000 |
| Repeat wage same phase | `OK`; recorded 0, `remainingPhaseCapCents: 0` |
| Wage 13h | `CAPACITY_EXCEEDED` {ownerHours: 13, available: 12}, cash +0 |
| Custom work, no completed order | `NO_WORK_EVIDENCE`, enablingTool `harvest_field` |
| Custom job 20 units, no ownerHours | `OK`, recorded 6000 (F1: hour bound bypassed) |
| Custom job 20 units, ownerHours 20 | `CAPACITY_EXCEEDED` {ownerHours: 20, available: 12} |
| `quote_custom_job` | 3 offers; hours 4.0 / 4.5 / 8.0; report `ownerHours: 17` |
| `accept_custom_job` +11h | derived 15h → `CAPACITY_EXCEEDED` |
| `accept_custom_job` no hours | derived 4h → `NO_WORK_EVIDENCE` (no standing crop) |
| Season cap: prior 3,998,000, 4h × 2000 | `OK`; recorded 2000, season 4,000,000, remaining 0, cash +2000 |
| Season exhausted next call | `OK`; recorded 0, `dominanceBlocked: true` |
| `workedHoursToday = 10`, 6h request | `OK`; recorded 6000, `workedHoursToday` unchanged (F2) |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/ancillary-income.ts#ownerHourConflict` | yes | yes | yes | 9 |
| `src/farmbench/engine/ancillary-income.ts#offFarmWageCents` | yes | yes | yes | 5 |
| `src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry/finance.ts#record_ancillary_income` (handler) | yes | yes | n/a (registry tool) | 6 files |
| `src/farmbench/tools/registry/finance.ts#completedHarvestWorkEvidence` | yes | yes | yes | 2 |
| `src/farmbench/engine/custom-job-market.ts#customJobOwnerHours` | yes | yes | yes | 4 |

## Source files cited

- `src/farmbench/engine/ancillary-income.ts` — present
- `src/farmbench/tools/registry/finance.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present (`get_owner_status`)
- `src/farmbench/tools/registry/market-channels.ts` — present (`quote_custom_job`, `accept_custom_job`)
- `src/farmbench/engine/custom-job-market.ts` — present
- `src/farmbench/engine/scheduler/capacity.ts` — present (`ownerHoursForState`)
- `src/farmbench/engine/diversified-enterprises.ts` — present (`hostAgritourism` owner-hours parity)
- `src/farmbench/engine/labor.ts` — present (`workerAvailable`, `OWNER_OPERATOR_BANDS`)
- `src/farmbench/engine/wellbeing-system.ts` — present (`ownerStatusPayload`)

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/enterprise-economics.md#Ancillary income` | yes |
| `lat.md/community-welfare.md#Owner work capacity` | yes |
| `lat.md/community-welfare.md#Owner wellbeing` | yes |
| `lat.md/finance.md#Ledger` + `#Idempotent settlement and observation parity` | yes |

## Summary

- Source anchors checked: 6; missing: 0; unexported (required), zero-caller: 0.
- lat.md references unresolved: 0.
- Runtime probes: 14 scenarios, all executed; no probe crashed or was skipped.
- Unverified: full 365-day end-to-end re-run (limitation above); no live-provider behaviour.


## Implementation re-verification (2026-12-31)

Environment: same workspace tree, fixed seed 1 sessions via `createRun` → `createSession` → `invokeTool` inside the unit tests. No live model provider; no long-running sweeps.

### Exact commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/engine/ancillary-dominance-guard.test.ts` | pass (12 tests, 0 fail) after adding 4 regressions; includes F1 understate rejection, 4-unit settlement, shared owner-day budget, same-day phase cap-bounded replay |
| `bun test tests/unit/tools/enh-finance-integrity.test.ts` | pass (5 tests, 0 fail); covers later-day `ALREADY_SETTLED` |
| `bun test tests/unit/engine/p1-ancillary-income.test.ts` | pass (2 tests, 0 fail) |
| `bun test tests/unit/engine/custom-hire-operator-tools.test.ts` | pass (7 tests, 0 fail) — wage authority, per-call ceiling, dominance block, offers |
| `bun test tests/unit/final-equip-potato.test.ts` | 3 pass, 1 unrelated pre-existing failure (`partial potato fields can be booked`; not touched by this report) |
| `bunx biome check src/farmbench/tools/registry/finance.ts tests/unit/engine/ancillary-dominance-guard.test.ts tests/unit/final-equip-potato.test.ts` | pass (no issues) |

### Post-fix behavioral assertions

| Scenario | Expected | Observed |
|---|---|---|
| `record_ancillary_income { offerId: 20-unit offer }` (no `ownerHours`) | `CAPACITY_EXCEEDED`, cash unchanged | `CAPACITY_EXCEEDED`, `ownerHours: 20` |
| Same 20-unit offer with caller `ownerHours: 1` | `CAPACITY_EXCEEDED`, cash unchanged | `CAPACITY_EXCEEDED`, `ownerHours: 20` |
| 4-unit posted offer + completed machine-bound harvest order | `OK`, `recordedCents: 4000`, `workedHoursToday: 4` | as expected |
| `workedHoursToday = 10` + 6 off-farm hours | `CAPACITY_EXCEEDED`, cash unchanged | `CAPACITY_EXCEEDED`, `ownerHoursUsed: 10` |
| `workedHoursToday = 0` + 6 off-farm hours | `OK`, `workedHoursToday: 6` | as expected |
| Same-day replay in afternoon after morning settlement | `OK`, cap-bounded (6000 then 8000), balanced ledger | as expected |
| Later-day replay of same `(orderId, machineId)` | `ALREADY_SETTLED`, no cash movement | `ALREADY_SETTLED` |
| `offFarmHours: 13` | `CAPACITY_EXCEEDED` | `CAPACITY_EXCEEDED` (existing regression) |

### Scope of change

- `src/farmbench/tools/registry/finance.ts` — engine-derived owner hours with `customJobOwnerHours` / `CUSTOM_JOB_HOURS_PER_UNIT` and `Math.max` so caller input can only raise the charge.
- `tests/unit/engine/ancillary-dominance-guard.test.ts` — new F1/F2/F4 regressions.
- `tests/unit/final-equip-potato.test.ts` — import path repaired to `engine/finance.ts` for `completedHarvestWorkEvidence`.
- No `lat.md`, schema, catalog or golden/reference artifacts changed.
