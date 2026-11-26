# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Partially functional** (source-verified arithmetic and wiring; economic viability **not verifiable** without an authorized runtime probe).

Every cost seam named for the sprayer has a live writer and a scoring read: purchase/lease cash, fuel at quoted rates, chemical over-application/overlap waste, maintenance, repair, lay-up, and sale/auction net cash. `assertStateInvariants` runs on every tick and snapshot read, and `scoreFarmRun` includes the machinery NAV bucket. Hours, condition and the absolute-ordinal calibration clock are stored fields and therefore persist across tick/year boundaries. The completion-tick defect (F-01) understates wear/fuel/waste, so a fixed-seed year reconciles through the ledger but is not physically faithful.

## Evidence matrix

| Gate | Evidence | Exact source symbols / lines | Class | Result |
|---|---|---|---|---|
| Exposed | Tools for every profit lever: `buy_machine`/`lease_machine`, `refuel`, `spray_field`, `calibrate_equipment`, `schedule_maintenance`, `repair_machine`, `lay_up_machine`, `sell_machine`/auction tools | stages 1–11; `tools/registry.ts:380-441` | source-verified | Pass |
| Reachable | Opening 10,000,000¢ standard cash; used 7,350,000¢ immediate; lease 315,000¢/mo; new 14,000,000¢ financeable; lead 35 d fits 365-day horizon | `engine/run-config.ts#startingCapitalCentsFor:354`; `catalog/data/equipment.json:167-192`; `catalog/data/finance/finance.json` | source-verified | Pass |
| Executed | Dispatcher validates/normalizes/idempotency, batch rollback; handlers mutate state; scheduler/Night systems run in canonical order | `runner/dispatcher.ts:798-869, 1155-1421, 1557-1648`; `engine/tick.ts#CANONICAL_SYSTEM_ORDER:26-43` | source-verified | Pass |
| Effective | Cost seams post to `equipment`, `rent`, `fuel`, `crop_protection`, `repairs`, `contractor_expense`, `cash`; resale/condition feed NAV | stages 1–11; `engine/ledger.ts#CHART_OF_ACCOUNTS` | source-verified | Partial (F-01 understates) |
| Observable/recoverable | `buildObservation` exposes cash, NAV, postings, notices, work orders, deadlines, opportunities, machine readiness | `engine/observe.ts#buildObservation:1669-1848` | source-verified | Pass |
| Settled/durable | `assertStateInvariants` on every tick and snapshot read; `scoreFarmRun` computes both bases; machinery NAV bucket included; ledger balanced | `engine/tick.ts#runTick`; `engine/state/invariants.ts#assertStateInvariants`; `engine/scoring.ts#scoreFarmRun`, `#computeNav:461`, `#forcedLiquidationNav`, `#navAssetTotalCents:864-871` | source-verified | Pass |
| Repeatable/economical | `DAYS_PER_CROP_YEAR = 365`, `TICKS_PER_CROP_YEAR = 1460`; seed-addressed streams; `engineHours`, `condition`, `calibrationDays` (absolute ordinals) persist; guard paths fail safely | `core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`; `core/rng.ts#RNG_STREAMS`; `engine/calibration.ts#calibrationOverdue:202` | source-verified | Partial (profitability not measured) |

## Reconciliation sketch (source-derived, not a runtime result)

| Lever | Engine-derived amount | Source |
|---|---|---|
| New purchase | 14,000,000¢ (+ options), financed via `equipment_loan` cap 20,000,000¢ | `catalog/data/equipment.json:181`; `tools/registry/machinery.ts:352-417` |
| Used purchase | 7,350,000¢, condition 58, 2,000 h, immediate | `catalog/data/equipment.json:182`; `tools/registry/machinery.ts:434-445` |
| Lease | 315,000¢/mo × 12 = 3,780,000¢ | `catalog/data/equipment.json:183`; `engine/equipment-acquisition.ts#leaseMachineCostCents:71` |
| Fuel burn | 12 L/h × hours × (1 + calibration uplift + terrain uplift); yard 120¢/L + 15¢/L delivery, 2%/5% bulk, pump +20¢/L | `catalog/data/equipment.json:177`; `engine/machinery.ts#machineFuelBurnL:971`, `#dieselQuoteCentsPerL:843`; `engine/fuel-pricing.ts` |
| Over-application waste | 15% + 7.5% of `hours × areaRateAcH × rateLPerAcre`, priced at inventory unit value | `engine/calibration.ts:180-184`; `engine/machinery-system.ts:650-677` |
| Service | 2% of value + 12,000¢ per scheduled event | `engine/machinery.ts#machineMaintenanceCostCents:166` |
| Repair | `resale × conditionGain/100` (×1.5 express, /2 yard) + parts | `engine/machinery.ts#repairQuoteCents:585`; `tools/registry/machinery-repair.ts:193-196` |
| Lay-up | 8,500¢ once per machine-year | `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS:968` |
| Resale/auction | condition × hours × age × noise; net 3% commission + 15,000¢ transport; relist 7,500¢ | `engine/machinery.ts:1107-1123, 1195-1319` |
| NAV | `sum(resaleValueCents)` + cash − liabilities; forced haircut 0.75 on machinery | `engine/scoring.ts:461-462, 549, 658` |

## Complete trace

- **Public tool/action + exact schema.** Union of all tool schemas in stages 1–11; no sprayer-specific "profit" tool — profit is the emergent result of ledger postings and NAV readings.
- **Registration / availability predicate.** `TOOL_REGISTRY` built once from all domain entries, phase filtered by `availableToolsForState` (`tools/registry.ts:380-441, 498-517`).
- **Handler.** All handlers return the new `FarmState` and a result code; dispatcher commits state only on success and applies owner-exposure consequences (`runner/dispatcher.ts:1439-1459`).
- **Engine mutation.** Ledger postings via `applyEffects`/`postLedgerEntry` recompute `finance.cashCents`; machine seams mutated by wear/repair/calibration/lay-up/cold systems; inventory lots consumed at spray and refuel.
- **Scheduler/Night caller.** `runTick` runs `CANONICAL_SYSTEM_ORDER` with scheduler before machinery (`engine/tick.ts:26-43`); machinery Night block runs scheduled maintenance, lay-up, odometer (realism_v1), cold exposure and delivery notices (`engine/machinery-system.ts:301-314`); finance Night systems settle rent/leases/payroll (`lat.md/finance-night.md` and `engine/finance-system.ts`).
- **Persisted state + invariants.** `assertStateInvariants` is called by `runTick` and persisted reads; machine id uniqueness, bound machine/operator uniqueness, non-negative safe-integer money, ledger cash == `finance.cashCents` are enforced (`engine/state/invariants.ts:11, 795-842, 896-905`). Year rollover uses absolute day ordinals (`core/calendar.ts#absoluteRunDay`), so `calibrationDays` (dayOrdinal) and `layUpYearIndex` remain correct.
- **Observation/alert.** `scoreFarmRun`/`computeNav` produce the benchmark score; `buildObservation.finance.navCents` uses the same terminal-basis rule (`engine/observe.ts:1767-1773`).
- **Ledger/NAV settlement.** Both bases always returned; `terminalSettlementPosting` posts on forced-liquidation only (`engine/scoring.ts#environmentalQualityBreakdown` section, `season/attempt.ts#terminalSettlementPosting`). Scoring is lien-agnostic per design.
- **Exact source symbols.** `core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`, `#absoluteRunDay`; `engine/tick.ts#runTick:26-43`; `engine/state/invariants.ts#assertStateInvariants`; `engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#computeDetailedNav`, `#assertNavBreakdownReconciles:910`; `engine/machinery-system.ts#createMachinerySystem:144`; `engine/observe.ts#buildObservation:1669`.
- **Evidence class.** Source wiring and arithmetic **source-verified**; catalog/reference baselines **committed-artifact** (not proof of current runtime). Profitability is **not verifiable** — no fixed-seed dispatcher run was authorized. No **runtime-probed** claim.

## Notes / caveats

- Second-season persistence is **source-verified by field shape and ordinal arithmetic** only: `engineHours`/`condition` are stored on `MachineState`, `calibrationDays[kind]` is an absolute `dayOrdinal`, and `layUpYearIndex` is compared against `clock.yearIndex`. No second-season run was executed.
- Guard paths (mud, frost, wind, empty tank, overdue calibration, uncertified spray, breakdown) fail safely in source as enumerated in stage 11; their *economic* magnitude is not measured.
- Published profitability flags in `docs/reference/scripted-year-baseline.json` are **committed-artifact** and are explicitly **not** evidence that this entity is profitable — the persona prompt forbids using generic reference profitability as proof.
