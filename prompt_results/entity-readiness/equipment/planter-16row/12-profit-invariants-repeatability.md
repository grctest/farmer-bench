# 12 — Profit, invariants and repeatability

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

## Recorded probe configuration (not executed)

- Seed: `planter-16row-audit-2026`
- Ruleset: `standard`
- Opening scenario: `standard` (canonical opening)
- Horizon: 365 days (1 crop year)
- Runtime probe: **not performed** — this is a source-only audit. No fixed-seed
  dispatcher run was executed, so no runtime or profitability claim is made.

## Technical support

| Check | Symbol | Evidence | Class |
|---|---|---|---|
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | runs every validated tick and post-invoke (`runner/dispatcher.ts`), incl. machine/field/ledger/stand checks | source-verified |
| Ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry` | every acquisition/repair/service/lay-up/sale posts one balanced entry with once keys | source-verified |
| Tick | `src/farmbench/engine/tick.ts#runTick` | canonical multi-system order (machinery pass included); summary invariants always | source-verified |
| Scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | NAV includes machinery `resaleValueCents` and receivables | source-verified |
| Year boundary | `runTick` / `repossessExpiredLeases` / calibration day arithmetic | condition, calibration stamps, compaction and lay-up persist across `yearIndex` | source-verified |
| Second cycle | stage-01..11 loops | a second year re-uses the same acquisition, calibration, planting and disposal paths | source-verified (by construction; not executed) |

Reconciliation (structural, not measured): a new planter is 6.5 M c (21-day lead),
a lease is 146,250 c/mo (12 months = 1.755 M c/yr, returning at expiry) and a
used unit is 3,412,500 c. The 9 ac/h capacity covers more ground in the good
window than an 8-row unit, but the breakdown hazard (capped 0.25→0.6) and the
`machineWorkRateFactor`, `weatherWearMultiplier` and calibration/overdue penalties
are the only structural risks present; the planter's own worn condition does not
slow throughput (F-P16-01), so the assumed "larger exposure to breakdown per
acre" is under-modelled on the rate axis.

## Economic result

**Not established.** Source-only. No fixed-seed 365-day run was executed, and a
generic reference margin would not prove `planter_16row` profitability. The
following facts are structural and verified, but they do not establish profit:
purchase/lease prices; 21-day lead; 9 ac/h; 4500 kg (plus option weights) into
`compactionAfterPass`; 365-day/1 h calibration; 12% population error when
overdue; 100-hour service interval; breakdown hazard; 3% + 15,000 c auction
netting; used-basis NAV haircut.

## Open findings (all carried from earlier stages)

| ID | Severity | Summary |
|---|---|---|
| F-P16-01 | Medium | Planter condition does not scale planting rate (`plant` excluded). |
| F-P16-02 | Medium | Leased planter is calibration-overdue from day 0. |
| F-P16-03 | Medium | `no_till_coulter` is option-only. |
| F-P16-04 | Medium | No seed buffer sized by 9 ac/h. |
| F-P16-08 | Medium | Used planter `fullConditionValueCents` is the new list price. |
| F-P16-05 | Low | Three auction constants have zero callers. |
| F-P16-06 | Low | `zoneStandPlanterParity` has zero callers. |
| F-P16-07 | Low | Shared `IMPLEMENT_INCOMPATIBLE` code for underpower. |
| F-P16-09 | Low | No once-per-interval calibration guard. |

## Verdict rationale

Invariants, ledger, tick and scoring seams are live and the loop is structurally
repeatable. The rate-axis modelling gap (F-P16-01) and the calibration/lease gap
(F-P16-02) prevent a "fully functional" verdict; runtime support and economic
viability remain unverified.

## Implementation update (2026-12-30)

All findings tied to this stage are implemented and verified; see the "Implementation status" table in findings-and-fixes.md.
