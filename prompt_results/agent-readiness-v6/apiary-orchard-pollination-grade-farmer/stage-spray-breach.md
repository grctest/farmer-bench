# Stage 4 — Spray breach

`contractBloomSpray` is supposed to price a bloom spray beside rented hives through standing, the fee docket and colony health — not just a notice.

Verdict: **Partially functional** (F106-02: fee and standing move, fruit grade does not).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `contractBloomSpray` derives evidence from persisted spray work orders, not a caller label (`src/farmbench/engine/apiary-gates.ts:144-175`). | source-verified |
| Reachable | A spray work order must be `active`/`complete`, operation `spray`, matching field, with applied tick inside the contract window (`apiary-gates.ts:153-171`). | source-verified |
| Executed | Settlement computes `bloomSprayBreach` and `bloomSpray` (`bees.ts:1609-1621`); `beekeeperFallout` returns `standingHit: 12`, `feeDockShare: 0.25` for uncoordinated bloom spray (`src/farmbench/engine/apiary-quality.ts:1009-1026`). | source-verified |
| Effective (fee) | `feeFactor = (1 - feeDockShare) * forageScale * coverage * settlementRiskFactor` (`bees.ts:1644-1648`); recorded as `beekeeperFeeDockShare` (`bees.ts:1708-1709`). | source-verified |
| Effective (standing) | `beekeeperHit` drives neighbour complaints and notices (`bees.ts:1798-1811`, `:1846-1848`). | source-verified |
| Effective (colony health) | Spray-drift health loss is applied separately on the colony path (`bees.ts:1128-1160`). | source-verified |
| **Missing** | The harvest pollination factor (`crop-completion-harvest.ts:1198-1217`) reads hives and forage weather but never reads `contractBloomSpray`/`bloomSprayBreach`; no fruit-grade dock exists. | source-verified |

## Trace

- Tool/action: `spray_field` work order while a pollination contract is active.
- Handler: work-order spray handler; evidence read by `contractBloomSpray`.
- Engine mutation: contract settlement fields `bloomSpray`, `sprayOrderId`, `beekeeperFeeDockShare` (`bees.ts:1694-1726`).
- Scheduler/Night: apiary Night settlement (`bees.ts:1562-1738`).
- Persisted state/invariants: contract fields persisted on `apiaryContracts`.
- Observation/alert: breach reason in `deliveryBasis` (`bees.ts:1683-1690`).
- Ledger/NAV: fee dock changes the pollination cost posted to ledger (`bees.ts:1758-1776`).
- Source symbols: `apiary-gates.ts#contractBloomSpray`, `apiary-quality.ts#beekeeperFallout`.
- Evidence class: source-verified; runtime not re-probed.
