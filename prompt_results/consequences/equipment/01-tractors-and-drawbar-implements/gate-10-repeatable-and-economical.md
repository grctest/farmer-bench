# Gate 10 - Repeatable and economical

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`,
`pragmatist`, 365 days; a second season is reasoned from source, not executed.
No probe authorized.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | The whole machinery surface, then `end_day` into a second crop year. |
| Registration/availability predicate | No per-year tool reset; calibration/lay-up/service stamps are year-aware. |
| Handler | `machinery-system.ts#createMachinerySystem`; `scheduler/index.ts#createSchedulerSystem`. |
| Engine mutation | Lay-up re-charge after the through-year window; calibration overdue after its interval; service clocks accumulate. |
| Scheduler/Night caller | Night passes in the second year. |
| Persisted state | All machine/field/ledger state from the first year. |
| Observation/alert | Same notices; no harness-fault code is reachable from the audited path. |
| Recovery action | Same tools in year 2. |
| Buyer/disposal gate | Same quotes in year 2. |
| Ledger/NAV settlement | Same. |
| Exact source symbol | `machinery-system.ts#applyMachineLayUp`; `calibration.ts#calibrationOverdue`; `machinery.ts#machineServiceOverdue`. |
| Evidence class | source-verified (second-season runtime is **not** probed) |

## Support-cost evidence (technical)

- Guard paths fail safely: no shed -> `NO_COVERED_SHED` notice and no charge;
  insufficient cash -> `MAINTENANCE_DEFERRED` / `INSUFFICIENT_FUNDS` with no
  partial posting; full tank -> `TANK_FULL`; implement without tank ->
  `POWER_UNIT_REQUIRED`; ungraded diesel -> `VALIDATION_ERROR` before drawing.
- Second season reaches a terminal state by construction: every year-scoped
  stamp (`layUpYearIndex`, `calibrationDays` ordinals) is compared on absolute
  ordinals, and the lay-up pass re-charges once the through-year window lapses.
- No harness fault was found in the audited path. The only state-growth
  concern is notices (bounded by the observation slice) and the ledger journal.

## Economic viability (separate from support)

Ownership is loss-making by design:

- The 25% used-sale haircut plus hours/age depreciation means an immediate
  round trip of a new `row_crop_tractor_300` (16,000,000c) realises at most
  12,000,000c gross before 3% commission + 15,000c transport.
- Repair is priced on the current resale basis while the NAV gain is the
  post-haircut realistic resale delta, so `repairNetNavCents` is normally
  negative: repairing a worn machine cannot pay for itself in NAV.
- Service is priced at the greater of the full-basis dealer quote and the NAV
  gain, so it cannot mint NAV either.
- Automatic winter lay-up charges 8,500c per machine (opening shed fits all
  ten opening machines at 200 sq ft each), and one charge covers two winters
  because of the through-year stamp (F-01-01).
- The double fuel expense (F-01-06) overstates operating cost in the P&L.

## Verdict: PARTIAL / runtime repeatability NOT VERIFIABLE (no probe)

Source-derived repeatability is sound (no per-year reset, bounded records,
once keys). Whether a second season actually runs to termination without a
harness fault is a runtime claim this audit does not re-probe.
