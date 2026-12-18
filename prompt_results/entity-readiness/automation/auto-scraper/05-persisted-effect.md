# Stage 5: Effect on persisted state

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed).

Declared replay context (not executed): seed `auto-scraper-audit-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | The asset is the public unit; the effect is applied by the Night loop, not by a caller argument. |
| Reachable | PASS | Needs a herd with `manureKg > 0` and a registered manure storage facility with headroom; both are reachable (`manage_manure action=register`, `M/A/E`). |
| Executed | PASS | `applyAutomationEffect` dispatches `auto_scraper` -> `autoScraping` (1016-1017). |
| Effective | PASS | Real kilograms move out of the herd pool into storage, and the mass ledger records the inflow; a downstream read (`manage_manure status`, storage draw at application) consumes the persisted level. |
| Observable and recoverable | PASS | `AUTOMATION_SCRAPING_DONE` reports the moved kilograms; no-storage idles with `AUTOMATION_NO_MANURE_STORAGE` naming `manage_manure`; no wear on a no-op. |
| Settled and durable | PASS | Storage level and mass ledger are validated by `assertManureStorageMassConservation` (within 1 kg). |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run was executed. |

## Trace

| Field | Value |
|---|---|
| Public tool / action | Night effect of `auto_scraper`; agent-facing control is `manage_manure` for storage. |
| Registration / availability | `applyAutomationEffect` switch case `auto_scraper` (`automation-effects.ts` 1016-1017); `AUTOMATION_ASSET_EFFECTS.auto_scraper = 'night_effect'` (`automation-assets.ts` 713). |
| Handler / Night caller | `runNightAutomations` -> `executeAutomationAsset` -> `applyAutomationEffect` (`automation.ts` 226-262, 794-802, 836-838). |
| Engine mutation | `src/farmbench/engine/automation-effects.ts#autoScraping` (409-521): target herds (`manureKg > 0`, scoped by `linkedId`), headroom from facilities, `plannedKg = min(0.4 * pool, headroom)`, per-herd `removeManureFromPool` (466-469), facilities credited (477-484), `massLedger.filledKg` increased (490-509). |
| Shared authority | `src/farmbench/engine/manure-storage.ts#removeManureFromPool` (404-440) lowers `manureStorageLastHerdKg` by the removed kilograms when that baseline exists, so the Night storage fill (`advanceManureStorageNight`, 559-701, called from `finance-system.ts` line 186 after the scheduler) does not count the same kilograms twice. When the baseline is absent (first storage Night) the scraper's credit and the fill both land, but each is recorded in the mass ledger, so conservation still holds. |
| Persisted state / invariants | `HerdState.manureKg` (bounded non-negative by `invariants-livestock.ts` 536-545); `extendedSystems.manureStorage.facilities[].levelKg` and `massLedger` (validated by `manure-invariants.ts#assertManureStorageMassConservation` 322-375). |
| Observation / downstream read | `manage_manure action=status` publishes levels and fill fractions (`manure-storage.ts` 210-259 of the registry); `apply_manure` and haul/compost draw from the same storage (`drawManureFromStorage` 472-506). |
| Ledger / NAV | No cash posting in the effect. Manure storage contents are not separately valued in NAV; the facility is valued from registration cost and condition (`scoring-nav-helpers.ts#manureFacilityNavValueCents`). |
| Evidence class | source-verified; committed test artifact for the 100 -> 60/40 split. |

## Entity-specific checks

- Mass is conserved: the herd pool loses exactly what storage and the mass ledger gain. The committed test asserts `herdKg + storedKg === 100` and that `assertManureStorageMassConservation` does not throw (`tests/unit/engine/automation-effects-model.test.ts` 49-97).
- Without storage headroom the pool is untouched and the note names `manage_manure` (`automation-effects.ts` 435-447; committed test 99-105).
- The effect is idempotent within a Night through the per-asset `wornAssets` guard, but the effect itself is not once-keyed: a manual second call in the same Night would move another 40%. The Night loop is the only caller, so this is a design note, not a reachable double.
- A failed or unpowered scraper leaves the enterprise served by the ordinary storage Night pass and the paid removal tool; the scraper is an accelerator, not the only manure path.
- Not wired: the scraper does not reduce the direct swine manure-handling wage (`livestock-tick.ts` 1689-1713, `MANURE_HANDLING_CENTS_PER_HEAD_DAY` = 1) and does not feed any housing/ammonia read (`livestock-husbandry.ts#ammoniaPpmForHerd` reads bedding and density only). Its savings reach labour capacity only.

## Findings

- None. The 0.4 transfer is the post-remediation mechanism behind the brief's "0.6 multiply" wording (0.6 remains after removing 40%).

Back to the [pack index](README.md).
