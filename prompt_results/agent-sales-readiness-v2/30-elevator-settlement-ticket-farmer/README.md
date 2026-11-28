# The elevator settlement ticket farmer — agentic readiness audit (current-source re-run)

**Verdict: ready with caveats.** Inspection defects, bin mixing, shrink, dockage and grade haircuts all reach cash through the live `settle_elevator` path, and the ticket is fail-closed reconciled to posted cash. Open gaps: the canonical grade-discount helper is reported but a different number is deducted; the published `elevatorSettlementCents` has no internal caller; caller price/basis on the settlement tool are only echoed; and reference/preview evidence is weaker than the in-tool guard.

## Method and evidence labels

Docs-first grounding: root `README.md` plus non-test `lat.md` docs — `events-markets#Markets and prices`, `enterprise-economics#Chains and sale paths`, `compliance-trade#Documents and label constraints`, `finance#Ledger`, `finance#Night settlement`, `marketing-channels#Elevator and freight`, `tools#Observations`. Persona: fixed seed `--seed 1`, haul/inspect/book/settle, independently recompute the ticket.

- **source-verified** — file opened, symbol and live-caller chain traced in current `src/`.
- **runtime-probed** — read-only call into current code (none used in this pack).
- **committed-artifact** — published JSON scenario inspected, not executed.

No live model provider and no dispatcher run (would write run artifacts outside the assigned folders); no runtime cash delta is claimed.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Moisture/dockage/damage flags and a pre-haul ticket preview are visible. |
| 2. Inspection | [stage-2-inspection.md](stage-2-inspection.md) | Seeded reveal downgrades grade and posts dockage to cash. |
| 3. Bin mixing | [stage-3-bin-mixing.md](stage-3-bin-mixing.md) | Provenance moisture spread changes grade and pays dockage. |
| 4. Grade discount | [stage-4-grade-discount.md](stage-4-grade-discount.md) | Canonical helper is reported; the posted haircut is computed differently. |
| 5. Ticket build | [stage-5-ticket-build.md](stage-5-ticket-build.md) | Built from the real lot with fail-closed cash reconciliation. |
| 6. Settlement cents | [stage-6-settlement-cents.md](stage-6-settlement-cents.md) | Object form now delegates to the ticket; numeric form has no live caller. |
| 7. Tool wiring | [stage-7-tool-wiring.md](stage-7-tool-wiring.md) | Registered and settled; no-lot path is preview-only. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash/NAV effect; committed seed-1 case lacks a ticket assertion. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-05 with symbol-level fixes and partially-resolved note. |

## Cross-cutting source facts (source-verified)

- `settle_elevator`: `tools/registry/logistics.ts:1292` (`name`), exported via `logisticsToolEntries` (`:892`) and global registry (`tools/registry.ts:159`).
- Ticket builder `engine/elevator.ts:871-935`; reconciliation `engine/elevator.ts:1095-1104`, called at `logistics.ts:1844-1863`.
- Inspection `engine/elevator.ts:743-801` → `logistics.ts:1601` → grade downgrade `:1613-1623` → dockage cash post `:1776-1799`.
- Bin mixing `engine/elevator.ts:816-833,342-359` → `logistics.ts:1612,1671-1675`.
- Grade discount `engine/market-sale-paths.ts:145-151` → reported only at `logistics.ts:1735-1739,1964`; posted haircut `:1748-1753,1832`.
- `elevatorSettlementCents` `engine/elevator.ts:274-289` (object form delegates at `:280-282`); public re-exports only (`public/engine.ts:476`, `public/engine-markets.ts:38`).
