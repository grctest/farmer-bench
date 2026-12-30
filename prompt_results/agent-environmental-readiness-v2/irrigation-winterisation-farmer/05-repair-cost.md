# 05 — Repair cost: `BURST_PIPE_REPAIR_COST_CENTS` settlement

**Verdict: works — the bill is real, settled, and cannot be charged twice.** The Night burst
posts a 65,000 c balanced entry (`repairs` debit / `cash` credit) keyed once per field per crop
year; `repair_burst_pipe` then clears the stamp for 0 c because Night already billed it.

## Anchors

- `src/farmbench/engine/water-rights.ts#BURST_PIPE_REPAIR_COST_CENTS = 65_000` (line 1041).
- `src/farmbench/engine/water-rights.ts#BURST_REPAIR_WINDOW_DAYS = 21` (line 1044).
- `src/farmbench/engine/water-rights.ts#burstPipeOutcome` (line 1093) — the single price
  authority (`repairCostCents`).
- `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` (line 26) — posts
  `repairs` debit / `cash` credit through `postOnceKeyedLedgerEntry` with
  `burstIrrigationRepairOnceKey(fieldId, yearIndex)` = `settlement:burst-irrigation-repair:<field>:<year>`
  (line 13).
- `src/farmbench/tools/registry/infrastructure.ts#repair_burst_pipe` (line 684) — public repair
  action.

## Billing flow

1. Night: `settleAgronomyCharges` posts the 65,000 c entry once per field-year and the agronomy
   tick stamps `burstUntilDay` and `burstCostPosted: true` (`agronomy.ts:2385–2398`).
2. `repair_burst_pipe`: looks up the field; returns `UNKNOWN_FIELD` if missing and
   `NO_IRRIGATION_NEEDED` if neither active nor stamped.
   - If `burstCostPosted` is already `true` (Night billed), it clears the stamp with **no**
     ledger posting (`settledFrom: 'night:burstRepairs'`, `chargePosted: false`).
   - If a stamp exists without the posted marker, it posts the 65,000 c entry itself
     (`settledFrom: 'burstPipeOutcome.repairCostCents'`, `chargePosted: true`), guarding with
     `INSUFFICIENT_FUNDS` when cash is short.
   - `clearBurstFromField` removes both `burstUntilDay` and `burstCostPosted` so a second call
     cannot re-charge.

## Runtime evidence (seed 1)

`coldSnap` and `repairRecovery` in `probes/probe-winterisation.seed1.out`:

```json
"burstPostings": [{
  "day": 285, "phase": "night", "tick": 1139,
  "memo": "Burst irrigation pipe repair (F-001)",
  "entries": [
    { "accountId": "repairs", "direction": "debit", "amountCents": 65000 },
    { "accountId": "cash", "direction": "credit", "amountCents": 65000 }
  ],
  "onceKey": "settlement:burst-irrigation-repair:F-001:0"
}]
```

After `repair_burst_pipe` on the already-billed field:

```json
"repair": {
  "code": "OK",
  "data": {
    "fieldId": "F-001", "repairCostCents": 65000,
    "settledFrom": "night:burstRepairs",
    "chargePosted": false,
    "enablingTool": "winterise_irrigation"
  }
},
"cashDeltaOnRepair": 0,
"postingsDeltaOnRepair": 0,
"fieldAfterRepair": { "burstUntilDay": null, "burstCostPosted": null },
"repairAgain": { "code": "NO_IRRIGATION_NEEDED" }
```

The once key is also visible in the ledger; a second Night in the same crop year does not add a
second burst posting (`repeatFreeze.burstPostings: 1`).

## What works

- The bill equals the published constant and is derived from `burstPipeOutcome`, not a
  caller-supplied number.
- Double-charge is blocked at two levels (once-keyed ledger entry + `burstCostPosted` marker +
  `clearBurstFromField`).
- The repair action is discoverable through `get_winterisation_status.enablingTool` and the
  `BURST_PIPE` notice.
- Ledger accounts are sensible: `repairs` (not `utilities`) for the burst, vs `utilities` for
  the 6,000 c winterisation.

## Gaps

- None functional in this stage. One observability nit: the repair result reports
  `repairCostCents: 65000` even when `chargePosted: false`, which is correct as the *job*
  value but could read as a fresh charge; adding `settledCostCents: 0` alongside
  `repairCostCents` would remove the ambiguity.
- `settleAgronomyCharges` falls back to `burstPipeOutcome({ winterised: false, overdue: true,
  coldSnap: true })` when a `BurstRepairRecord` has no `repairCostCents` (`agronomy-charges.ts:49`),
  which keeps the price authority single. (`source-verified`.)

## How to fix

No fix required. Suggested polish: add `settledCostCents` to the repair response and a
regression test that a `burstCostPosted` field returns `chargePosted: false` and leaves the
ledger length unchanged.

