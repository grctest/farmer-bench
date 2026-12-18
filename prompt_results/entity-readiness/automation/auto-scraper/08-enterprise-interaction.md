# Stage 8: Interaction with the enterprise it serves

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed).

Declared replay context (not executed): seed `auto-scraper-audit-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | The manure chain is public through `manage_manure`, herd status and the manure/overflow alerts. |
| Reachable | PASS | The scraper serves herds with manure and storage facilities; both are reachable. |
| Executed | PASS | `autoScraping` mutates herd pool and storage level on the Night path. |
| Effective | PARTIAL | A downstream read consumes the persisted storage level, but the scraper has no effect on the housing/pen state it nominally serves and does not reduce the one direct manure-handling wage. |
| Observable and recoverable | PASS | Storage reconciliation, freeboard and overflow alerts come from `manureAlerts`; a scraper failure leaves the ordinary storage pass and paid removal as the fallback. |
| Settled and durable | PASS | Mass ledger is conserved and validated. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run was executed. |

## Trace

| Field | Value |
|---|---|
| Public tool / action | `manage_manure` (`field_work`, `M/A/E`, order 19.1) for storage registration, status, haul, compost and application; `get_automation_status` for the scraper itself. |
| Registration / availability | `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` (120-...); no predicate. |
| Handler / Night caller | `autoScraping` (`automation-effects.ts` 409-521) called from `runNightAutomations`; storage Night pass `advanceManureStorageNight` (`manure-storage.ts` 559-701) from `finance-system.ts` line 186 (after the scheduler). |
| Engine mutation | Herd `manureKg` down; facility `levelKg` and `massLedger.filledKg` up; storage Night fills the remaining generation delta and applies overflow clamp. |
| Persisted state / invariants | `HerdState.manureKg`; `ManureStorageState`; `manure-invariants.ts#assertManureStorageMassConservation`. |
| Downstream reads | `manage_manure action=status` levels/fill fractions/days-to-full (`manure-storage.ts` registry 210-259); `apply_manure` and haul/compost draw storage (`drawManureFromStorage` 472-506); `manureAlerts` for overflow/freeboard; MMP animal-unit authority (`manure-management.ts#manureStorageAnimalUnits`). |
| Ledger / NAV | The transfer posts no cash. Storage facility NAV is registration cost x condition, not contents (`scoring-nav-helpers.ts#manureFacilityNavValueCents`). |
| Evidence class | source-verified. |

## Entity-specific checks

- **Control Night.** With no automation asset, no power seam and no input seam, `runNightAutomations` composes only early-returning passes: `advanceInfrastructureNight` returns through `applyStorageNightTail`/`applyPumpDependentOrderExposure` when there are no assets, `advanceDrainageNight` skips fields without `drainage`, `advanceWasteInspectionNight` returns without waste, `chargeAutomationAnnualMaintenance` and `chargeAutomationLabourNight` no-op with no assets, and `advancePowerNight` no-ops without a power seam (`automation.ts` 547-560, 859; `power-system.ts` 361-368). The opening state does carry grain-bin/silo infrastructure, so a strict control must be a constructed minimal state, not the full opening. This is a source argument; the canonical hash equality was not runtime-checked.
- **Downstream consumption.** The manure storage level written by the scraper is read by the storage status projection and by storage draws. The mass ledger is the audited persisted truth.
- **Housing chain.** `ammoniaPpmForHerd` reads bedding condition and density, not the manure pool (`livestock-husbandry.ts` 1897-1926); no housing, welfare or health read consumes the scraper's delta. A scraper that stops therefore does not change any housing consequence today, only the pool/storage split and labour capacity.
- **Direct manure wage.** The Night swine manure-handling charge (`livestock-tick.ts` 1689-1713, 1 cent/head/day) is not reduced by a scraper. The scraper's advertised 1 h/day saving reaches only the scheduler's overhead reserve (`capacity.ts` 533-544).
- **Not silently unserved.** If the scraper is unpowered or unbound, the storage Night pass still credits new generation and the paid `remove_manure` tool remains available; the failure is an accelerator loss, not a dead-end.

## Findings

- [AS-F05](findings-and-fixes.md#as-f05-medium-idle-assets-still-earn-the-labour-capacity-saving) - the labour saving is granted for assets that never execute.
- [AS-F08](findings-and-fixes.md#as-f08-medium-per-asset-lastrun-never-shows-a-rule-driven-execution) - the agent cannot see the scraper's last Night outcome per asset.

Back to the [pack index](README.md).
