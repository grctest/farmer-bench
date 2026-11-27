# Stage 9 — Repair and parts (`flower_cutter`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `repair_machine` with full/express/yard/dealer paths (`registry/machinery-repair.ts#repairToolEntries`). |
| Schema | Generated closed keys include `machineId`, `express`, `vendor`, `partsInStock`; caller price keys ignored. |
| Engine | `repairQuoteCents` (1.5× express, `machinery.ts:855-867`), `repairDowntimeDays` (`:824-852`), `repairPartsDelayDays` (`:810-816`), `repairValueGainCents`/`repairNetNavCents` (`:896-919`), `readyTickAfterDays` (`:923-931`). |
| Scheduler/Night | Repair sets `outOfService`/`readyTick`; repairing auto-resumes paused orders (per `lat.md/scheduler.md`). |
| State/invariants | Condition restored through `withRecomputedResale`; no stale resale left behind. |
| Observation/alert | Quote and downtime disclosed; refusal returns unchanged state. |
| Ledger/NAV | Balanced repairs/cash posting; NAV uplift equals the published value-gain helper. |
| Symbols | `machinery.ts#repairQuoteCents/#repairDowntimeDays/#repairValueGainCents`; `registry/machinery-repair.ts#repairToolEntries`. |

**Evidence matrix:** price/downtime from published bands — source-verified; rejected quote consumes nothing — source-verified (handlers return original state on gate failure); restored condition/hours match the quote — source-verified via `withRecomputedResale`.

**Regressions:** positive — a dealer repair restores condition by the quoted gain with one balanced posting; negative — an unaffordable/parts-delayed quote leaves cash, condition and order unchanged.
