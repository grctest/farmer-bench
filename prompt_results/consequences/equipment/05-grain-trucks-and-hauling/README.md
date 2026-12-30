# Consequence audit — grain trucks and hauling

Source-derived audit for `prompts/consequences/equipment/05-grain-trucks-and-hauling.md`, re-run against the
current tree on 2026-12-28. No runtime probe was authorised or executed.

## Verdict

**Partially functional** (source-verified).

- **Technical:** the haul load gate (payload, spring-frost axle, capable-truck), delivery booking, tractor/truck
  double-booking refusal, truck wear/fuel/service/calibration, breakdown, fire, breakdown-attached machine spill,
  wet-holding/mycotoxin quality, elevator settlement, lot receipt idempotency, repair/recovery and ledger/NAV
  settlement are all implemented and reachable from the public dispatcher. **Two required consequence seams are dead
  code** — the haul-path grain spill (`recordHaulSpill` et al.) and the trailer-bed carryover contamination gate —
  and the GVW and CDL refusals are unreachable with the shipped truck/destination catalog.
- **Economic:** **Not verified.** The profitability of a legal vs neglected vs recovered haul cycle, the 730-day
  receivables carry, and the P1/P2/P3 economics were not re-probed; they are derived from published formulas and
  constants only.

## Run identity

| Field | Value |
|---|---|
| seed | 1 (default), repeat 2 and 3 |
| ruleset | standard |
| opening scenario | `standard` |
| observability / detail | full; livestock detail `herd` |
| perturbation | baseline |
| difficulty | standard |
| stance | pragmatist |
| horizon | 365 days (730 days for delayed receivables / carryover) |
| realism variant | `realism_v1` only for zoned harvest sources |

Opening truck: `machineId` = `equipmentId` = `grain_truck_25t`; condition 60, 6500 engine hours, 300 L tank,
summer fuel. Purchased second truck: catalog id `grain_truck_second`, generated `machineId` `M-###`, 7-day lead
time.

## Evidence classes used

| Class | Use in this report |
|---|---|
| **source-verified** | every claim in every gate, the causal chain matrix, findings and verification tables |
| **committed-artifact** | none used as current proof |
| **runtime-probed** | **none** — not authorised (prompt §1.5, §9) |
| **historical** | only the prior report's single finding (see `findings-and-fixes.md` → "Resolved since prior audit") |

## Top findings

- **F-01 (High)** — haul-path grain spill seam has zero callers; a haul spill is impossible (N5 partial).
- **F-02 (High)** — trailer-bed carryover contamination gate is unreachable and its recovery hint names an
  unregistered tool `clean_trailer_bed`.
- **F-03 (Medium)** — `GVW_BREACH` cannot fire: no tare weight is added and the 25-ton payload cap is below 80,000 lb.
- **F-04 (Medium)** — CDL refusal cannot fire: every shipped destination is ≤ 42 km, far below the 150-air-mile
  exemption.
- **F-05 (Medium)** — `sell_machine` ignores an open `machine.spill`, letting a spilling truck be sold before
  Night cleanup.
- **F-06 (Medium)** — `machineSpillObservation` has no caller; spill state is unreadable via `get_machinery_status`
  or observation.
- **F-07 (Low)** — spill containment is auto-settled at Night; the notice asks for an action no tool offers.
- **F-08 (Low)** — an unlisted destination name resolves to a neutral buyer standing.

## Gate summary

| Gate | Outcome |
|---|---|
| 1 Triggerable and reachable | Partially met |
| 2 Immediate and stateful | Met |
| 3 Progressive and bounded | Met |
| 4 Propagating | Partially met |
| 5 Persistent | Met |
| 6 Observable and actionable | Partially met |
| 7 Recoverable at real cost | Met |
| 8 Valued and refused correctly | Met (one collateral gap) |
| 9 Settled and durable | Met |
| 10 Repeatable and economical | Met (unprobed economics) |

## Files

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Caveats

- No fixed-seed dispatcher probe, test, lint, typecheck, `lat check`, full check or provider call was run.
- Every "can be reached" statement is a static reading of tool registration, phase windows and handler guards; it
  is not an observed run.
- `prior/` and `probes/` were left untouched; only the report files above were overwritten.
