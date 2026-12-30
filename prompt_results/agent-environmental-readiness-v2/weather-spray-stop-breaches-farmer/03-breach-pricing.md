# 03 — Breach pricing

**Question:** does working through a spray stop actually settle a real financial penalty
(`priceSprayStopBreach`), and is the penalty visible and consequential?

## What works

`priceSprayStopBreach` (`src/farmbench/engine/spray-ticket-terms.ts:285`) is wired into the
spray completion path in `applySprayWorkOrderCore`
(`src/farmbench/engine/crop-operations.ts:1281`). When the completion-day weather exceeds
the ticket cutoff it:

1. records a `spray_drift` violation via `recordViolation`,
2. routes into `applySprayDriftComplaints` (so downwind neighbours can be charged),
3. returns `stopCostHours: SPRAY_STOP_COST_HOURS` (2 h).

The caller then posts a real ledger entry and notice
(`crop-operations.ts:1289-1330`):

- debit `crop_protection` / credit `cash` for `stopCostHours * SPRAY_STOP_HOURLY_COST_CENTS`
  (2 × 1,500 c = **3,000 c**),
- adds notice `NOTICE-SPRAY-STOP-BREACH-<order>` with code `SPRAY_STOP_BREACH`.

Runtime probe on seed 1 (`probes/probe-breach-pricing.seed1.out`), day 111, cutoff
`{windKphMax:10, rainRisk:0}`:

| Item | Observed |
|---|---|
| Notice | `SPRAY_STOP_BREACH: "Spray WO-002 worked through wind cutoff on F-001"` |
| Cash before → after settlement | 9,998,443 c → 9,995,443 c (**−3,000 c**) |
| Ledger postings | `Spray stop breach rebook (WO-002)`: debit `crop_protection` 3,000 / credit `cash` 3,000 |
| Violation immediately after settlement | `spray_drift` |
| After the Night compliance sweep | adds `spray_stop_breach` (day 111) |
| Nightly inspection (probability 1) | notices include `Inspector fined a spray_stop_breach violation (6000c)` |
| Compliant pass (cutoff 100) | 0 `SPRAY_STOP_BREACH` notices, 0 violations, 0 c ledger delta |

The Nightly inspection lottery that prices the violation is real:
`src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight:14` draws a seeded
inspection at the published probability (default 10 %), pays
`INSPECTION_FINE_CENTS[kind]` (`src/farmbench/engine/compliance.ts:870`, 
`spray_stop_breach: 6000`, `spray_drift: 7500`), escalates on repeats and marks the
violation inspected.

## What is broken or missing for an AI agent

**The stop-breach violation kind is only created on the next Night sweep by parsing the
notice text.** `priceSprayStopBreach` records `kind: 'spray_drift'`. The
`spray_stop_breach` violation is added by `recordSprayStopBreachViolations`
(`compliance.ts:936`), reached only through `sweepComplianceFilings`
(`compliance.ts:341`), which matches `SPRAY_STOP_BREACH` notices and extracts the field id
with a regex (`/ on (\S+)\s*$/`). If the notice wording changes, or a run is replayed from a
state where the sweep didn't run, the `spray_stop_breach` kind disappears.

**The penalty is flat and local.** `SPRAY_STOP_HOURLY_COST_CENTS = 1500` is file-local in
`crop-operations.ts:132`; 2 hours of rework costs 3,000 c regardless of acres, product or
rate. A breach on a 40-acre pass with a 1 L/ac product is 75 % of the 4,000 c chemical bill,
but a breach on a 5-acre pass costs the same. The `SPRAY_STOP_COST_HOURS` constant is
published in `spray-ticket-terms.ts:48`; the hourly rate is not.

**The immediate violation is the wrong kind.** A worked-through stop books `spray_drift`,
not `spray_stop_breach`, so an agent reading `get_nmp_status`/compliance requirements sees a
drift violation before a stop-breach violation, and a night sweep is needed for both fines.

**No probability/fine preview in the tool result.** The booking response does not tell the
agent what a breach will cost; it only reports `stopRule` indirectly through the ticket.
The `get_spray_stop_status` preview gap (stage 1) compounds this.

## Fix

- In `spray-ticket-terms.ts#priceSprayStopBreach`, record both kinds directly (or record
  `spray_stop_breach` and keep the drift complaint route), instead of relying on a notice
  regex at Night. Keep the existing dedupe key `day:fieldId`.
- Publish the hourly stop rate next to `SPRAY_STOP_COST_HOURS`
  (`SPRAY_STOP_HOURLY_COST_CENTS`) and scale the rebook hours by acres (e.g. a base of 2 h
  plus a per-acre term bounded by `SPRAY_TICKET_REWORK_HOURS_CAP`).
- Add a regression test that completes a spray with a breached cutoff and asserts the
  ledger posting, notice, and both violation kinds exist at settlement without a Night pass.

## Evidence

- `probes/probe-breach-pricing.seed1.ts` / `.out` (`runtime-probed`).
- `source-verified`: `spray-ticket-terms.ts:48,285-334`, `crop-operations.ts:132,1276-1335`,
  `compliance.ts:341-360,870-895,936-960`, `finance/compliance-night.ts:14-90`.
