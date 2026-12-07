# Stage 7 - Profit and repeatability

Can multiple documented moves and legal sales complete within 365 days, does bounded history keep the certificate a later sale needs, and is the persona technically supported versus economically viable?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | movement + sale tools |
| Reachable | Pass | gate/certificate path |
| Executed | Pass | handlers live |
| Effective | **Not established** | no runtime probe |
| Observable/recoverable | Pass | paging + status |
| Settled/durable | Pass | cap retains earliest purchase row |
| Repeatable/economical | **Not established** | no 365-day run |

## Trace

- **Tool/schema:** movement, sale, processing, product sale.
- **Registration/availability:** as stages 2-6.
- **Handler:** as stages 2-6.
- **Engine mutation:** movement append + ledger.
- **Scheduler/Night caller:** settlement.
- **Persisted state/invariants:** movement cap and high-water ids.
- **Observation/alert:** movement pages.
- **Ledger/NAV:** `scoreFarmRun`.
- **Source symbols:** `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP`, `#appendHerdMovement`; `src/farmbench/engine/livestock-sale-gate.ts#certificateForHerd` (owner `livestock-movements.ts`).
- **Evidence class:** source-verified mechanics; economics **not re-probed**.

## Assessment

Technical retention is handled: the earliest purchase row survives trimming, so a later sale can still prove its prerequisite. Economic viability of the compliant-mover persona is **not established** without a run. MV-02 means the audit credit cannot be earned from movement evidence alone.
