# Gate 7 — Recoverable at real cost

Service, calibration, repair, parts, cleanup, replacement and mitigation must be
reachable, bounded and charged once; repair must not erase wear history or
restore full value for free.

**Gate verdict: PARTIAL.** Repair and calibration are priced and once-keyed;
routine maintenance is an unbounded cheap full heal (F1); cleaning has no live
recovery (F2); spill cleanup cannot be reached (F3).

## Recovery comparison (source-verified)

| Recovery | Tool | Cost | Time | Condition gain | Once-guard |
|---|---|---|---|---|---|
| Dealer repair | `repair_machine {vendor:'dealer'}` | `dealerRepairQuoteCents` = resale-at-condition × gain/100 (+50% express) | 2–9 days by gain, parts, peak, express | caller-bounded gain, capped at 100 | `repairLedgerOnceKey` checked before writes |
| Yard repair | `repair_machine {vendor:'yard'}` | half dealer quote + 1 stocked spare-part; 4 crew hours behind skill/fatigue gate | one day shorter | same | same |
| Routine service | `schedule_maintenance` / automatic | `2% × (purchaseCost ?? resale) + 12_000c` | none (Night) | **100 − condition** | no once-key needed (clock resets) |
| Calibration | `calibrate_equipment` | worker hours only (default owner unpaid) | same phase | clears one kind's debit | stamp overwrite |
| Shop job | `manage_shop` `open_repair_job`/`complete_repair_job` | parts + bay hours, real repair on completion | bay/downtime | real `repairMachine` | job record |
| Cleaning | `clean_implement` | 2,500c | 1 worker hour | fouling→0 | none (and tool unregistered) |
| Spill cleanup | Night `settleMachineSpills` | 3,600c + 15c/L | automatic | marks cleaned | per-spill once-key |
| Fire cleanup | Night `settleMachineFireCleanup` | 4,500c | automatic | none (cleanup only) | per-fire once-key |
| Replacement | `buy_machine`/`lease_machine` | catalog price / lease | lead time | new asset | duplicate-equipment check |

## Bypass check

- **F1:** service is cheaper than repair at low condition and clears
  `outOfService`/`readyTick` without downtime. Example from source: a machine at
  condition 40 with a 1,000,000c full-condition basis has a 40-point dealer
  repair quote ≈ `resale×0.4` (hundreds of thousands of cents) versus a service
  fee of `2%×value + 12,000` (tens of thousands). Exact values depend on current
  resale, but the ordering is structural: service always charges the flat fee,
  repair always charges the proportional gain.
- Repair cannot double-charge: the once-key binds machine, workshop job, prior
  condition and gain; a replay returns `ALREADY_SETTLED`
  ([[src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries]]).
- Repair does preserve history: `lastRepairKey`/`lastRepairTick` are stamped and
  condition gain is capped; but the *condition* itself is restored, and the
  service path restores it more cheaply.
- `unlay_machine` (8,500c) and `draw_machine_from_layup` (free) perform the same
  release; the free path dominates the paid one (F7).

## Evidence

Source-verified. Cash and condition deltas are integer cents/points in the
quoted symbols. No runtime probe.
