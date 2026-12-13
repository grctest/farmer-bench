# Stage 6 - Force majeure

**Question:** does `claim_force_majeure` reject a claim without evidence and grant relief with it?

**Answer:** yes. The gate is real and evidence comes only from state. The filing it relies on is farm-wide and permanent, and the fee posts later as cash, not as a payable.

## What works (source-verified)

- `claim_force_majeure` (`src/farmbench/tools/registry/advanced-systems.ts:1824-1915`) requires an open contract (`:1836-1849`) and derives evidence from state: the filed record, a recorded safety-inspection sign-off, and `zeroTicks >= windowTicks` (`:1850-1867`).
- Caller booleans are ignored and echoed (`:1850-1852`); a denied claim returns `CLAIM_DENIED` and leaves the contract open (`:1868-1878`); a granted claim writes `relieved` with zero delivered/shortfall lines and a `FORCE_MAJEURE_RELIEF` notice (`:1880-1912`).
- `forceMajeureClaimStatus` (`src/farmbench/engine/marketing-contracts.ts:1655-1680`) is the shared gate, also used by the read tool and the filing helper.
- The relief fee is charged when the relieved contract reaches its delivery day: `forceMajeureReconciliationCents` posts `marketing` debit / `cash` credit (`marketing-contracts.ts:1022-1081`).
- Checked-in tests assert caller booleans alone are denied and recorded evidence grants (`tests/unit/tools/wave-b-coop-hedging-fixes.test.ts:216-300`; read, not run).

## What is broken or missing for an agent

### R36-04 - One filing relieves the whole farm for the rest of the run

`file_force_majeure` writes `state.forceMajeure = { filed, zeroTicks, windowTicks }` (`marketing-contracts.ts:239-301`) and nothing ever clears or dates it (reference scan: only this writer). The claim gate reads it without a contract, crop or field scope (`advanced-systems.ts:1853-1867`). One valid filing therefore satisfies `weatherRecord` for every future contract claim in the run, and the record persists across years in a multi-year run.

**Why it matters:** force majeure becomes a permanent, farm-wide relief lever rather than a window-scoped event. The fee per relieved contract is the only cost.

**Fix:** stamp the filing with year/day and expire it after the event window (or require the event to be active at claim time), and scope the evidence to the contract's crop/fields.

### R36-05 - The relief fee is deferred cash, and the relieved contract is locked

The fee is not posted at claim time and no payable is created; it posts only when the contract reaches delivery (`marketing-contracts.ts:1022-1081`). If the run ends first, the fee is never paid. After relief the contract is no longer `open`, so it cannot be rolled or cancelled; the only exit is the delivery-day reconciliation.

**Fix:** post the relief fee at claim time (or an explicit payable), and document that relief freezes the contract.

## Evidence

- Source symbols: `claim_force_majeure`, `forceMajeureClaimStatus`, `forceMajeureReconciliationCents`, `fileForceMajeureRecord`.
- Live-caller chain: `file_force_majeure` (`src/farmbench/tools/registry/compliance.ts:863`) -> `forceMajeure` state; `claim_force_majeure` (`advanced-systems.ts:1824`) -> gate (`:1863`) -> relieved (`:1880-1912`); delivery (`marketing-contracts.ts:1022-1081`) -> fee.
- No dispatcher probe was run.
