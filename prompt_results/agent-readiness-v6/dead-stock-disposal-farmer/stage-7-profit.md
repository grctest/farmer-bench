# Stage 7 - Profit

Can prompt, late, compost, renderer, buried and neglected disposal be compared through charges, disease, standing, cash and NAV?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Method factors, fine constants and cap are published (`livestock-husbandry.ts:1454,1530-1542`; `predation.ts:134`). |
| Reachable | Pass | Every method has a tool path. |
| Executed | Pass | Each path mutates cash/disease/standing. |
| Effective | Pass (mechanism) | Prompt disposal avoids compounding; neglect accrues capped charges, complaints and outbreak risk. |
| Observable/recoverable | Partial | Charges are notices; the gate state is not disclosed. |
| Settled/durable | Pass | Ledger settles; NAV moves with cash and herd value. |
| Repeatable/economical | **Not verifiable** | No 365-day fixed-seed run; no seed-level profitability evidence. |

## Trace

- Public tool/action: both disposal families, `get_waste_status`.
- Registration/availability: animal-care, predation, operations.
- Handler: husbandry dispose, predation dispose, Night compounding.
- Engine mutation: cash, disease, neighbours.
- Scheduler/Night caller: `finance-system.ts:188`.
- Persisted state/invariants: settlement keys, notices.
- Observation/alert: disposal slice, `DISPOSAL_COMPOUND`.
- Ledger/NAV: `fines`/`cash` and disposal cost entries.
- Source symbols: `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge`, `#advanceDisposalCompounding`.
- Evidence class: source-verified for mechanism; economic result not re-probed.

## Notes

Prompt disposal is strictly cheaper than neglect in the source model (no compounding, lower outbreak pressure), but the magnitude relative to the disposal fee is unmeasured without a run.
