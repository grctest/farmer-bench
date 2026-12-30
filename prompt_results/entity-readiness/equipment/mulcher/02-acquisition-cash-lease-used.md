# 02 — Acquisition: cash, lease and used condition

## Scope

Verify `buy_machine` debits 1,200,000 c once, mints one unique mulcher, that the used path
(630,000 c, condition 58, 2,000 h) lowers price/work-rate and raises breakdown hazard, and
that `lease_machine` charges 27,000 c/month for 12 months with a zero-day lead. Confirm
`postLedgerEntry` and `assertStateInvariants` balance cash/asset in one transaction.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| New price 1,200,000 c from catalog | Pass | source-verified | `tools/registry/machinery.ts#buy_machine` lines 910–934 |
| One balanced ledger post (equipment debit / cash credit) | Pass | source-verified | `applyEffects` post at `machinery.ts` lines 1293–1311; `src/farmbench/engine/effects.ts:122–144` recomputes `finance.cashCents` from the ledger |
| `buyMachine` adds machine without re-debiting (`cashAlreadyPosted`) | Pass | source-verified | `src/farmbench/engine/equipment-acquisition.ts:49–76`; called at `machinery.ts:1311` with `cashAlreadyPosted: true` |
| Unique id / no duplicate second mulcher | Pass | source-verified | `nextMachineId` + `duplicateEquipmentAcquisition` (`tools/registry/machinery.ts:600–607`, `986–1003`) and `DUPLICATE_MACHINE` check |
| Used price 630,000 c and zero lead | Pass | source-verified | `usedPrice = equipment.used_price_cents`; `leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)` (`machinery.ts:911–937`) |
| Used condition 58 / 2,000 h | Pass | source-verified | `USED_MACHINE_CONDITION = 58`, `USED_MACHINE_ENGINE_HOURS = 2000` (`engine/machinery.ts:643–646`); stamped at `tools/registry/machinery.ts:1212–1214` |
| Used resale basis is haircut/appraisal, not relabelled new | Pass | source-verified | `realisticResaleValueCents(...)` at `machinery.ts:1221–1232`; `appraisalResaleCents` wear `h/5000`, aging `0.05*yr`, 25% haircut (`transaction-friction.ts:122–137`). For 630,000 c → 696,000×(1−0.4−0.1)×0.75 = 261,000 c |
| Used lowers `machineWorkRateFactor` | Pass | source-verified | `machineWorkRateFactor(58) = 0.8 + (58−40)/30×0.1 = 0.86` (`engine/machinery.ts:362–373`); multiplied into productive hours at `scheduler/index.ts:1126` |
| Used raises `breakdownHazard` | Pass | source-verified | `0.01 + 0.15×0.42×min(1,h/10)` at 58 condition = 0.073 vs 0.01 at 100 (`engine/machinery.ts:288–302`) |
| Lease: 27,000 c month 1 posted, months 2–12 scheduled | Pass | source-verified | `tools/registry/machinery.ts#lease_machine` 1836–1920 (`rent`/`cash` post, `LEASE-<id>-N` scheduled items) |
| Lease uses `leaseMachineCostCents` for total and month 1 | Pass | source-verified | `equipment-acquisition.ts:159–164`; `machinery.ts:1863, 1994, 2051` |
| Lease carries zero-day lead for T1 mulcher | Pass | source-verified | `leadTimeDays = equipmentLeadTimeDays(equipment)` = 0 from `lead_time_days: 0` (`engine/machinery.ts:663–679`) |
| Lease grants no sale equity | Pass | source-verified | `leased: true`, `resaleValueCents: 0` (`machinery.ts:1988–1994`) |
| Cash/asset invariant on acquisition | Pass | source-verified | `applyEffects` calls `assertStateInvariants`; `invariants.ts:286` enforces ledger cash == `finance.cashCents`; equipment NAV sums `machine.resaleValueCents` (`scoring.ts:862–864`) |

## End-to-end trace

- **Exposed:** `buy_machine` (order 44) and `lease_machine` (order 68), both `M/A/E`,
  provider-visible through `machineryToolEntries`.
- **Reachable:** the mulcher T1 tier passes `machineTierAllowedFor`; `start_work_order`
  does not gate acquisition. Cash must exceed cost or the handler returns
  `INSUFFICIENT_CASH` naming `borrow_operating_line`.
- **Executed:** `buy_machine` computes cost from the catalog row, posts a balanced
  `equipment`/`cash` entry through `applyEffects`, then calls `buyMachine` with
  `cashAlreadyPosted: true` (asset side only). Idempotent replay via an
  `equipment_order:<key>:` application marker.
- **Effective:** the machine joins `state.machinery.machines`; NAV reads
  `machine.resaleValueCents`; the used path writes condition 58 / 2,000 h and a
  haircut-adjusted resale; lease writes `leased`, expiry and a zero resale.
- **Observable:** `get_machinery_status` reports condition, hours, hours-until-service,
  lease flag/expiry and resale; `runConfig` money invalidation is exposed via `get_nav_breakdown`.
- **Settled / durable:** ledger posting is the single cash write; lease payments persist
  as `state.scheduled` rows settled in later ticks; lease expiry is repossessed at Night
  (`repossessExpiredLeases` in `createMachinerySystem`).
- **Repeatable:** a second acquisition of the same equipment id is refused as
  `DUPLICATE_EQUIPMENT` (one mulcher per farm); buying after selling is allowed.

## Findings

None for acquisition itself.

## Outcome

Acquisition path is fully wired for cash, lease and used; the only gap is that the machine
is not *needed* for its operations (see [03-work-enabled-compatibility.md](03-work-enabled-compatibility.md)).
