# Stage 7 — Profit

Stage verdict: **Not verifiable**. Evidence: **source-verified / committed-artifact**.

## Scope
Compare `sell_spot`, `schedule_delivery`/`haul_load`/`settle_elevator` and direct sales; shrink, drying credit, dockage, queue cost, inventory removal, cash and NAV across repeated storage cycles.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | sale tools registered once across outlets. | source-verified |
| Reachable | outlet gates + lot lineage. | source-verified |
| Executed | sale settlement runs once per outlet. | source-verified |
| Effective | caller-price rejection; shrink/grade applied. | source-verified |
| Observable/recoverable | specific rejection codes. | source-verified |
| Settled/durable | cash/receivables once; `assertStateInvariants`. | source-verified |
| Repeatable/economical | conditioned vs neglected arms source-supported; NAV delta unmeasured. | source-verified / not verifiable |

## Complete trace
- **Tool/action and schema:** `sell_spot`, `schedule_delivery`, `haul_load`, `settle_elevator`, direct sales.
- **Handler:** `tools/registry/logistics.ts#logisticsToolEntries`; `tools/registry/markets.ts`.
- **Engine mutation:** `elevator.ts#elevatorMoistureDisposition` / `#inspectionDefectReveal`; `market-sale-paths.ts#settledLotPriceCents`.
- **Scheduler/Night caller:** Night shrink/aging feed grade.
- **Persisted state/invariants:** unique lot ids; inventory removal once.
- **Observation/alert:** sale notices.
- **Ledger/NAV:** balanced cash posting; `scoreFarmRun`.
- Exact symbols: src/farmbench/engine/elevator.ts#elevatorMoistureDisposition / #inspectionDefectReveal; src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents; src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#scoreFarmRun.

## Positive path
A fixed-seed conditioned-storage season yields higher NAV than neglect.

## Negative / guard path
Seed-1 reference loss is not attributed to this persona (proposed probe required).

## Findings raised in this stage
E-42-1 (economic, not verifiable). No runtime success claimed.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
