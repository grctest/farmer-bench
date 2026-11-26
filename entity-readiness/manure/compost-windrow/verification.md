# Verification — compost windrow

## Scope and labels

Directly read: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`, and current `src/farmbench` sources for every cited symbol. No `bun test`, full check chain, dispatcher probe or provider. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none). No runtime success claimed.

## Symbol verification (grep)

Present: `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`, `DOMAIN_REJECTION_CODES`, `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `COMPOST_TURNS_REQUIRED`, `COMPOST_CURE_DAYS`, `COMPOST_FINISHED_SHARE`, `CompostWindrowRecord`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `advanceManureStorageNight`, `manureAlerts`, `manureReconciliation`, `manureStorageSafe`, `MANURE_STORAGE_KINDS`, `MANURE_PROFILE_BANDS`, `WASTE_DUTY_REGULATIONS`, `manureSetbackCheck`, `manureWinterSpreadAssessment`, `applySoilAmendment`, `AMENDMENT_PROFILES.compost`, `runTick`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`, `assertManureStorageState`, `manage_manure`, `apply_manure`, `sell_bulk_lot`.

Absent as claimed/found: a `compost windrow` key in `MANURE_STORAGE_KINDS`/`MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS` (F-06); priced turn/cure labour (F-06); setback/winter calls in `applyFinishedCompost` (F-12); callers of `manureReconciliation`/`manureStorageSafe` (F-11); turn/cure-due alerts (F-09); windrow NAV bucket (F-07).

## Cross-checks

- `TOOL_REGISTRY` uniqueness asserted (`registry.ts:452-462`); `manage_manure` single entry, no shadow windrow tool; closed schema includes `windrowId`/`windrow_id`/`feedstockKg`/`facilityId`.
- Guard codes (`NOT_FOUND`, `INSUFFICIENT_INVENTORY`, `RECORD_CAP_EXCEEDED`, `PREREQUISITE`, `ALREADY_CONTAINED`, `NOT_READY`, `UNKNOWN_FIELD`) all present in `tools/tool-codes.ts`.
- Source-derived: 3 turns / 60 days / 0.55 finished share / 12 windrow cap / 7-day turn spacing / 4,200¢ per acre amendment / 18 kg N/ha from `AMENDMENT_PROFILES.compost`.
- Cure reachability arithmetic: day-0 build, turns at day 0/7/14, cure at day 60 — inside the 365-day horizon (source-derived, not runtime).
- Night chain confirmed: `tick.ts#runTick:99-105` → `finance-system.ts:147` → `advanceManureStorageNight`.

## Not established

No fixed-seed dispatcher run, no second-windrow season measurement, no probe of `applyFinishedCompost` on a setback-breach field, no compost-specific economics. `lat` CLI not installed; `lat check` could not be executed. No `lat.md/` file modified.
