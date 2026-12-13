# Verification

Source spot-checks performed for this audit, and what was deliberately not run.

## Environment

- Batch rules (`prompt_results/_rerun/RULES.md`): workspace-only, unattended, source-only.
  No permission requests were made and no files outside this target folder were written
  (apart from the `DONE` line in `_rerun/completed.log`).
- No I/O errors (EIO) were encountered on the paths read.

## Not re-probed (runtime)

- No game run, dispatcher probe or live model provider was invoked. Every behavioral
  statement is read from source, not observed. In particular overflow fines, the compost
  cure cost and the winter-gate efficacy cuts are derived from code paths, not executed.

## Source checks that ground the findings

| Claim | Verified at |
| --- | --- |
| Storage advances on Night only | `finance-system.ts#createFinanceSystem` (`clock.phase !== 'night'` guard) -> `advanceManureStorageNight` |
| Night fill from herd-pool delta, headroom-proportional | `manure-storage.ts#advanceManureStorageNight`, `#manureReconciliation` |
| Overflow fine posts cash | `manure-storage.ts#advanceManureStorageNight` -> `pay(... 'fines')`; `MANURE_STORAGE_KINDS` |
| Compost cure labour posted once | `manure-storage.ts#advanceManureStorageNight` (`curedOnYearIndex` guard, `COMPOST_CURE_LABOUR_HOURS`) |
| Apply draws pool then storage, stamped | `registry/manure.ts` (`storageDrawn: true`, `removeManureFromPool`, `drawManureFromStorage`) |
| Night skips stamped records | `manure-storage.ts#appliedTodayKg` |
| Apply refuses when pool is short | `registry/manure.ts` (`INSUFFICIENT_INVENTORY` before the storage draw) |
| Variance read but never written | `manure-application.ts#manureVarianceActive`; grep of `manureVariances` writers (none) |
| Compost uses field-local weather | `manure-storage.ts#applyFinishedCompost` (`weatherForField`, `fieldWeatherProfileForField`) |
| Apply manure uses raw weather | `registry/manure.ts` (`dailyWeather(context.seed ?? 'farmbench', ...)`) |
| Double N credit | `manure-storage.ts#applyFinishedCompost` (`applySoilAmendment` + `calculateManureNutrients`/`applyNutrients`); `soil-amendments.ts#AMENDMENT_PROFILES` |
| Haul mints settled zero-value lot | `manure-storage.ts#haulManure`; `registry/manure.ts#sell_bulk_lot` (`saleSettled`) |
| Per-year haul cap | `manure-storage.ts#haulsForYear`, `MAX_MANURE_HAULS` |
| MMP cadence | `manure-storage.ts#mmpCadenceView`; penalties posted in `compliance.ts` |

## Limitations

- Line numbers can drift between commits; findings name symbols as well as files.
- No profit figure is claimed; the 365-day outcome is inferred from catalog prices, freight
  costs and the source gates.
