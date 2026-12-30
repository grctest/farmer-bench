# Stage 8 — Failure modes and recovery

_Evidence as of 2026-12-29. Seed `waste-duty-audit-2026`, ruleset `standard`, standard opening, horizon 365 days. Source-only; no runtime probe._

## Verdict

**Partially functional.** Overflow, missed collection, expired dead-stock deadline, setback breach, winter ban and a caller-forged nutrient value all have specific, non-destructive responses with a recovery path. Two gaps remain: an "insufficient spreader capacity" rejection does not exist because spreading capacity is unmodelled (WD-06), and the spill-liability path keeps charging an uncontained spill repeatedly (WD-01), so an agent that cannot pay has no bounded exposure. Dead-stock overdue notice is additionally gated on predation state (WD-07).

## Failure-mode matrix

| Failure mode | Rejection / consequence | Specific? | Non-destructive? | Recovery path | Evidence (class) |
|---|---|---|---|---|---|
| Overflow | `MANURE_OVERFLOW` notice + `fines` debit per kind (12,000/18,000/8,000 c) once per facility mark | yes | yes (only cash moves) | `manage_manure action=haul` or `apply`; mark clears at ≤90% fill | `manure-storage.ts:585-613` — source-verified |
| Missed collection | `COLLECTION_MISSED` notice with `enablingTool: collect_waste`, dated; sampled `container_return` duty (4,000 c) if inspection picks it | yes | yes | `collect_waste {collected:true}` resets `lastCollectionDay`; same-day repeat is a no-op | `waste-system.ts:515-545`; `operations.ts:231-305` — source-verified |
| Expired dead-stock deadline | `DEAD_STOCK_OVERDUE` notice (predation herds only); `dead_stock` duty 22,000 c when sampled | partial (WD-07) | yes | `manage_predation action=dispose` / `husbandry_task dispose`; `deadStockCompliance` drives the deadline | `predation.ts:1030-1064`; `waste-system.ts:688-708`; `livestock-husbandry.ts:1534` — source-verified |
| Setback breach | `setback_breach:*` warning, `efficacyFactor ×0.5`, `manure_runoff` violation; not blocked | yes | yes (applies at reduced efficacy) | next application on a compliant field; no undo of past record | `manure-application.ts:722-780`; `registry/manure.ts:568-590` — source-verified |
| Winter ban | `winter_rule:*`/`winter_ban_window`, ×0.5 efficacy, `manure_window` violation | yes | yes | wait out window or `issue_dnr_variance` (once per crop year, state-backed) | `manure-application.ts:281-370,183`; `registry/manure.ts:842-960` — source-verified |
| Unknown-distance field | `setback_unknown:state_distances_required`, ×0.5 efficacy, runoff violation | yes | yes | populate field distances (state), reapply | `registry/manure.ts:568-587` — source-verified |
| Insufficient spreader capacity | **Not modelled** — no gate | n/a | n/a | n/a | **WD-06** — source-verified |
| Caller-forged nutrient / mass value | `manure_kg` > herd pool → `INSUFFICIENT_INVENTORY` before write; `animalUnitCapacity`, `snowCoverCm`, `groundFrozen`, `emergencyDnrVariance` echoed in `ignoredArgs`; compost uses persisted `finishedKg` | yes | yes | supply real state/value; `apply_manure` never trusts a caller nutrient | `registry/manure.ts:245-260,432-500`; `manure-storage.ts:1052-1068` — source-verified |
| Uncontained reportable spill | `SPILL_PENALTY` + `COMMUNITY_COMPLAINT` notices and capped accrual | yes | yes | `contain_spill {spillId}` (charges `spill_cleanup` 45,000 c default) | `waste-system.ts:536-600`; `operations.ts:402-458` — source-verified |
| Unknown duty kind on `collect_waste` | `VALIDATION_ERROR` with `allowed: [...WASTE_DUTY_KINDS]` | yes | yes | pick a valid duty | `operations.ts:249-266` — source-verified |
| Unknown / contained spill on `contain_spill` | `UNKNOWN_ID` / `ALREADY_CONTAINED` | yes | yes | correct id | `operations.ts:413-430` — source-verified |

## Recovery and money-mint check

- **No cash mint found**: `chargeWasteDuty` always debits `utilities`/`fines` and credits `cash` from the fixed duty table; the `haulManure` sale lot has `valueCents: 0` and `saleSettled: true`, and `sellBulkLot` refuses a second payout (`tools/registry/manure.ts:62-90`).
- **No nutrient mint**: `apply_manure` replays the efficacy-scaled engine calculation, refuses `manure_kg` over the herd pool, and never accepts a caller nutrient/profile value; `applyFinishedCompost` only uses the persisted `finishedKg`.
- **Unbounded exposure**: WD-01 means an uncontained spill's liability does not stop at the published `spillSize × 500` — `advanceWasteInspectionNight` re-posts the full liability each Night. This is a recoverable-state drain rather than a mint, but it is still an unmodelled repeated cost.

## Complete trace

- **Public tool / action and exact schema:** as stage 1 (waste reads + `collect_waste`/`record_spill`/`contain_spill`) and stage 5 (`apply_manure`, `manage_manure`, `issue_dnr_variance`).
- **Registration and availability predicate:** `operationsToolEntries` (orders 40/41/57/58/59), `manureToolEntries` (order 19), `manureStorageToolEntries` (order 19.1); no availability gates.
- **Handler:** inline operations handlers; `applyManure`; `manureStorageToolEntries`; predicate handlers.
- **Engine mutation:** ledger charges, notices, violations, `programsState.applications` stamps, field soil only on the applied path.
- **Scheduler / Night caller:** `advanceWasteNightTick` (`lending-night.ts:237`), `advanceWasteInspectionNight` (`automation.ts:576`).
- **Persisted state and invariants:** `extendedSystems.waste`, `programsState.applications/funds`, `notices`, `extendedSystems.compliance.violations`, `field.soil`; `assertWasteState`, `assertManureStorageMassConservation`, `assertManureApplicationRecords`.
- **Observation / alert:** notices with `enablingTool`; `manureAlerts`; `get_waste_status`/`get_spill_status`; `apply_manure` returns `warnings`, `efficacyFactor`, `ignoredArgs`.
- **Ledger / NAV settlement:** `chargeWasteDuty` (`utilities`/`cash`); `advanceWasteNightTick` + `payOrAccrue` (`fines`/`cash` or `accounts_payable`); `applySoilAmendment` per-acre cost.
- **Exact source symbols:** `chargeWasteDuty`, `wasteDutyCostCents`, `manureStorageSafe`, `advanceWasteNightTick`, `contain_spill`, `collect_waste`, `record_spill`, `applyManure`, `deadStockDeadlineHours`.
- **Evidence class:** source-verified.

## Status

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: partially verified
