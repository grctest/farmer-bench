# Stage 5 — Shortfall

Does a missed or short delivery trigger a real shortfall charge or haircut through `contractSettlementCents`, rather than a notice-only warning?

**Verdict: mint defect.** Partial delivery does post a real cash haircut, but the formula is per-call rather than cumulative, so a fully delivered contract can be charged twice; a missed slot charges nothing at all.

## Probe

```sh
PROBE_SEED=1 bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probe-current.ts
```

Fixed seed: `1`, repeated at `2`. Cases `H_shortfall_overcharge`, `J_missed_slot_night`, `F_slot_and_day_unbound`.

Observed results:

- `H_shortfall_overcharge` (commitment 100 bunches):
  - first call delivers 40 -> `shortfallQuantity: 60`, `shortfallPenaltyCents: 900`;
  - second call delivers 60 -> `shortfallQuantity: 40`, `shortfallPenaltyCents: 600`;
  - total delivered = 100, total penalty = **1,500c**.
- `J_missed_slot_night`: contract due day 5, night of day 10 runs `end_phase`; contract remains `signed`, `settledLotIds: []`, one scheduled delivery remains, and the cash delta is **-88,418c**, identical to the no-contract control with a flower cooler (**-88,418c**). No shortfall charge is posted.
- `F_slot_and_day_unbound`: settled on day 250 against a day-200 contract; `shortfallPenaltyCents` = 0.

Observed ledger delta for the shortfall bug: overcharge of **1,500c** on a completed 100-bunch commitment; **0c** on a missed slot.

## Source inspected

- `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract` (`shortfallUnits = max(0, contract.committedQuantity - quantity)`, line ~1548)
- `src/farmbench/engine/specialty-contracts.ts#specialtyShortfallCents`
- `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`shortfallPenaltyCentsPerUnit: 15`)
- `src/farmbench/tools/registry/markets-specialty.ts#specialtyContractDeadlines` (read-only)
- `src/farmbench/engine/market-system.ts` (no specialty shortfall/night hook)

## Findings

- **F-04 (mint defect)**: shortfall must be computed against remaining undelivered commitment (or persist `deliveredQuantity` and accumulate), not against the current call's quantity. A missed due day needs a Night settlement or a late-settlement refusal that charges the published rate.
- `contractSettlementCents` is not the shortfall authority for florist settlement: it computes the undiscounted base; the shortfall is subtracted separately from `identityPreservedSettlementCents` output.
