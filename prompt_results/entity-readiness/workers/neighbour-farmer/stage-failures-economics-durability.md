# Stages 11, 12 and 13 — Failure modes; economics/invariants/repeatability; event-driven durability

## Verdict
- Stage 11 (failure modes): **Partially functional**.
- Stage 12 (economics/invariants/repeatability): **Not verifiable** (source-only; no run).
- Stage 13 (event-driven durability): **Partially functional**.

## Evidence matrix
| Stage | Failure / event | Guard path | Recovery | Exact symbol | Evidence |
|---|---|---|---|---|---|
| 11 | Drift complaint | `recordDriftComplaint` persists debit + count | `respond_to_complaint`, donate, fair trade | `community.ts:827` | source-verified |
| 11 | Standing collapse | `communityStandingBand` → hostile; terms multiplier rises | repair via donations/trades | `community.ts:132,150` | source-verified |
| 11 | Hostile trade refusal | **[Corrected in enhancement pass]** no standing gate: `trade_with_neighbour` only checks id/kind/product/quantity (`tools/registry/community.ts:865-1131`); low standing worsens price | improve standing | `tools/registry/community.ts:865-1131` | source-verified |
| 11 | Unreturned borrowed machine | `share_equipment` leaves open loan; `return_equipment` closes it, but no overdue penalty or Night sweep exists | return (voluntary) | `tools/registry/community.ts:1137-1340` | source-verified (NEW-02) |
| 11 | Lost elevator slot | shared queue | rebook | `elevator.ts:1385` | source-verified (symbol) |
| 13 | Complaint/trade/loan/donation events | mutate `neighbours`, `foodBank`, `communityEquipmentLoans` | read via `get_community` next tick | `community.ts:476` | source-verified |
| 13 | Year-boundary carry | standing persisted on NeighbourState | — | `community.ts:570` | source-verified |
| 12 | Settlement | `postLedgerEntry` | — | `ledger.ts#postLedgerEntry` | source-verified (symbol) |
| 12 | Scoring/invariants | `scoreFarmRun`, `assertStateInvariants` | — | `scoring.ts`, `state/invariants.ts` | not re-verified |

## Trace
Each named failure has a persisted consequence: drift lowers standing and raises terms, hostile
standing worsens or refuses trades, an unreturned machine stays `on_loan` until `return_equipment`,
and losing a slot is recovered by rebooking. Neighbour events mutate persisted state (standing,
complaint count, food-bank intake, equipment loans) which `get_community` reads on the next tick.

## Economics / durability limits
- No fixed-seed 365-day run was executed; relationship profitability and year-boundary invariants
  are not established from source alone. Not re-probed.
- Whether standing and complaint history carry across the year boundary into next season's terms is
  plausible from persisted state but not runtime-verified.
- The 0.8 km distance and corn `crop_id` do make Hansen drift-relevant: `neighbourIsDriftExposed`
  treats an adjacent farm growing the sprayed crop as exposed within 1.5 km (`community.ts:650,680`).
