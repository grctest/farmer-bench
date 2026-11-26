# Stage 12 — Profit, invariants and repeatability

**Stage verdict:** Partially functional / **economic viability not verifiable**. Invariants and scoring include the loader, structures it would touch, and their NAV; state persists across ticks and year boundaries at the source level; a second season can be reasoned about but was not run. Evidence `source-verified` plus `committed-artifact` for published reference figures; runtime `not re-probed`.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `assertStateInvariants` covers loader and structures | `engine/state/invariants.ts:795,842,896-906`, structure/storage checks `:342-436`; hub `assertStateInvariants` invoked on ticks and persisted reads (`code-quality-improvements.md`) | source-verified | Durable | Pass |
| `scoreFarmRun` includes loader, structure condition and NAV | `engine/scoring.ts#computeDetailedNav:461-465,498-511,549-571`; `#environmentalQualityBreakdown:311-319`; structure write-down `:254-270`; forced-liquidation haircuts `:658,687` | source-verified | Settled | Pass |
| Tick persistence / snapshot durability | `engine/tick.ts#runTick:...`, `CANONICAL_SYSTEM_ORDER:30,35`; `engine/facade.ts#snapshot`, `#endPhase`; `persistence/snapshot-storage.ts#writeSnapshotImpl`, `#readSnapshotImpl` | source-verified | Durable | Pass |
| Year-boundary persistence of hours/condition/service clock | `machine.engineHours`, `lastServiceEngineHours`, `condition`, `calibrationDays`, `layUpYearIndex` are state fields, not tick-local; `core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR` | source-verified | Repeatable | Pass at source level; not runtime-probed |
| Guard paths fail safely | stage 11 matrix | source-verified | Repeatable | Pass by source inspection |
| 365-day fixed-seed run reaches terminal state without harness faults | reference artifact + `scripts/check-reference-year.ts` | committed-artifact | Repeatable | **Not established for this entity** — published 365-day reference is a crop/layer scripted driver, not a skid-loader season; seed 3 profitable, seeds 1–2 unprofitable per `lat.md/validity-evidence.md`. Runtime not re-probed |
| Economic viability of one loader season | source arithmetic below | source-verified arithmetic | Economic | **Not verifiable** — no dispatcher P&L, no loader revenue path (stage 1/9 defect) |

## Source-derived arithmetic (not a P&L result)

All figures below are `source-verified` arithmetic from catalog/engine constants, seed 7 anchor, `standard`, canonical opening, 365-day horizon:

- New purchase: 3,000,000¢ cash; used: 1,575,000¢ at 58 condition / 2000 h; lease: 67,500¢ month 1 + 11 × 67,500¢ scheduled = 810,000¢ over 12 months (`catalog/data/equipment.json:424-426`, `tools/registry/machinery.ts:352-355,741-779`).
- Fuel: 5 L/h (`equipment.json:420`), 70 L tank with 5 L reserve → 13 h usable per full yard fill; yard diesel base 118¢/L catalog (120 fallback) + 15¢/L delivery, −2% at 500 L and −5% at 1000 L (`fuel-pricing.ts:4-42`, `catalog/data/products/fuel.json:9`). A full 70 L top-up costs roughly 70×(118+15)=9,310¢ before bulk tiers (source arithmetic, not an executed quote).
- Maintenance: `round(value × 0.02) + 12,000¢` per service (`machinery.ts:152-172`), due every 100 engine-hours (`#machineHoursUntilService:156-163`); scheduled service restores condition to 100 (`machinery-system.ts:1190-1195`).
- Lay-up: 8,500¢ once per machine per year (`machinery-system.ts:968`, `machinery-logistics.ts:744-767`).
- Resale/auction: condition × hours × age (4%/yr, floor 0.4) × ±10% noise, less 3% commission and 15,000¢ transport (`machinery.ts:1107-1123,1195-1248,1300-1319`); relist 7,500¢.
- **No source-verified revenue stream exists for loader construction work:** `construct` work orders do not change structure condition (`SL-001`) and `repair_structure` charges cash rather than paying for loader output (`SL-002`). Therefore a profitable loader season cannot be derived from source, and no profitability claim is made.

## Full end-to-end trace

- **Public tool / exact schema:** tools across stages 1–11; `end_phase`/`end_day` for clock advance, `get_observation` for terminal state. All schemas validated by `runner/tool-validation.ts#validateToolArgs` and normalized by `registry-types.ts#normalizeToolArgKeys` at `runner/dispatcher.ts:1387`.
- **Registration / availability:** `TOOL_REGISTRY` immutability and name uniqueness (`registry.ts:380-441`); `availableToolsForState:498-517`; `providerVisibleTools:520-522`.
- **Handler / engine mutation:** purchase, work orders, wear/fuel, repair, lay-up, sale handlers as traced in stages 1–11; all mutations go through engine helpers and `applyEffects`/`postLedgerEntry`.
- **Scheduler / Night caller:** `createStandardSystems` (`engine/systems.ts:142,147,166,192`) and `CANONICAL_SYSTEM_ORDER` (`tick.ts:30,35`) run scheduler then machinery then finance; Night composer runs `runScheduledMaintenance`, `applyMachineLayUp`, `applyMachineColdExposure` (`machinery-system.ts:301-309`).
- **Persisted state + invariants:** `facade.ts#endPhase` → `runTick` → `assertStateInvariants`; snapshots content-hashed and revalidated on read (`persistence/snapshot-storage.ts`, `persisted-json.ts#parsePersistedState`).
- **Observation / alert:** `buildObservation` projects machine/work-order/deadline/opportunity views; enabling-tool hints validated (`engine/enabling-tool-integrity.ts`); second-season intent can be planned from status fields.
- **Ledger / NAV settlement:** `postLedgerEntry` balanced postings; `engine/state/nav.ts#navFor`/`#terminalNavCents`; `scoreFarmRun` dual-basis; `season/attempt.ts#terminalSettlementPosting` only on forced-liquidation basis.
- **Callers / rollback / duplicates / units / phase/horizon:** all called helpers have live callers documented in stages; tool IDs and machine IDs unique; money integer cents; 365-day/1460-tick horizon from `core/calendar.ts`. Runtime re-probe of a full loader season was **not** performed.

## Finding references

- `SL-001`, `SL-002` (Critical/High) — the missing construction payoff is also why no loader revenue path can be shown.
- `SL-007` (Medium) — initial used NAV basis overstated.
- No economic verdict beyond **Not verifiable** is asserted.
