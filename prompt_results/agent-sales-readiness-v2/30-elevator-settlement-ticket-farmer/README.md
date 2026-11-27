# The elevator settlement ticket farmer — agentic readiness audit (v2 re-check)

**Verdict: ready with caveats.** Inspection defects, bin mixing, moisture shrink, dockage and grade haircuts all reach cash through the live `settle_elevator` path, and the ticket is reconciled to posted cash with a fail-closed guard. The remaining gaps are that the published `elevatorSettlementCents` calculator has no internal caller, and that the canonical `gradeDiscountFromPriceCents` value is reported but not the amount actually deducted.

## Method and evidence labels

- Grounded in `README.md` and non-test `lat.md` docs (`events-markets`, `enterprise-economics`, `compliance-trade`, `finance`, `marketing-channels`, `validity-evidence`, `agent-readiness`).
- All claims are **source-verified** by opening the cited files and tracing live callers. No runtime probe completed (see prompt 29 README for the environment note); no result is fabricated.
- Committed reference evidence is labelled as such: `docs/reference/scripted-year-baseline.json:126-143` records `grade_moisture_settlement` seed 1 with `settle_elevator OK`, `ledgerBalanced:true`, `targetValueFlowCents:43691`.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Moisture/dockage/damage flags visible in observation and the matrix preview. |
| 2. Inspection | [stage-2-inspection.md](stage-2-inspection.md) | Seeded reveal downgrades grade and posts dockage to cash. |
| 3. Bin mixing | [stage-3-bin-mixing.md](stage-3-bin-mixing.md) | Provenance spread changes grade and pays dockage. |
| 4. Grade discount | [stage-4-grade-discount.md](stage-4-grade-discount.md) | Canonical helper is reported; the posted haircut is computed differently. |
| 5. Ticket build | [stage-5-ticket-build.md](stage-5-ticket-build.md) | Built from the real lot with a fail-closed cash reconciliation. |
| 6. Settlement cents | [stage-6-settlement-cents.md](stage-6-settlement-cents.md) | `elevatorSettlementCents` is a published calculator with no live caller. |
| 7. Tool wiring | [stage-7-tool-wiring.md](stage-7-tool-wiring.md) | `settle_elevator` registered and settled; no-lot path is preview-only. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash/NAV effect; committed seed-1 elevator case recorded. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-05 with symbol-level fixes. |

## Cross-cutting source facts

- Live settlement tool: `src/farmbench/tools/registry/logistics.ts:1290-2008` (`name:'settle_elevator'` at `:1292`), exported in `logisticsToolEntries` (`:892`) and registered globally (`tools/registry.ts:159`).
- Ticket builder: `engine/elevator.ts:871-935`; reconciliation helper `engine/elevator.ts:1095-1104`; used at `logistics.ts:1838-1863`.
- Inspection: `engine/elevator.ts:743-801` called at `logistics.ts:1601-1610`; grade downgrade at `:1613-1623`; dockage posted at `:1776-1799`.
- Bin mixing: `engine/elevator.ts:816-833` called at `logistics.ts:1612`; dockage `engine/elevator.ts:342-359` called at `logistics.ts:1671-1675`.
- Grade discount: `engine/market-sale-paths.ts:145-151` called at `logistics.ts:1735-1739` (reporting only); posted haircut computed at `logistics.ts:1748-1753`.
- Published legacy calculator: `engine/elevator.ts:274-289`, re-exported at `public/engine.ts:476` and `public/engine-markets.ts:38` with no internal caller.
