# Findings and fixes — compost windrow (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` only (2026-11-30). Open findings are **source-verified**; prior packs are **historical/committed-artifact**. No runtime provider, dispatcher probe, `bun test` or full suite was run. 4 finding(s) remain open; every previously-open finding now closed by current source is listed under **Resolved since the prior audit** with its exact closing symbol.

## Open findings (still present in current source)

### M-07 — Compost turn/cure labour is recorded but never charged or capacity-gated [Medium]

- **Evidence (source-verified):** `turnCompost` adds `COMPOST_TURN_LABOUR_HOURS = 1.5` to `windrow.labourHours` (`manure-storage.ts:99,839-870`) and `advanceManureStorageNight` adds `COMPOST_CURE_LABOUR_HOURS = 2` on cure (`:101,592-596`). But the `manage_manure` handler's `pile`/`turn` cases (`tools/registry/manure-storage.ts:160-190`) call `buildCompostPile`/`turnCompost` directly with no owner-hour gate and no `labour` debit, unlike perennial actions which use `perennialCapacityGate`/`chargePerennialHours` (`tools/registry/perennial-blocks.ts:42-64`). The recorded hours therefore do not constrain action, and no cash/owner-hour cost posts.
- **Exact fix:** Add an owner-hour gate and a `labour` debit to the `pile`/`turn` actions in `tools/registry/manure-storage.ts`, mirroring `chargePerennialHours`, and post the recorded `labourHours` as a cost at cure.
- **Symbol targets:** `tools/registry/manure-storage.ts#manureStorageToolEntries` (pile/turn cases); `engine/manure-storage.ts#turnCompost`/`#COMPOST_TURN_LABOUR_HOURS`/`#COMPOST_CURE_LABOUR_HOURS`; `tools/registry/perennial-blocks.ts#chargePerennialHours`.
- **Positive regression scenario:** Three turns inside the interval charge 4.5 owner hours and post one debit each; cure posts the 2-hour debit.
- **Negative regression scenario:** A sixth daily compost action returns `OWNER_HOURS_EXCEEDED` with `enablingTool: end_day` and no mutation.

### M-04 — No field-scout read of windrow/facility state [Medium]

- **Evidence (source-verified):** A `tools/registry/` search finds `manureStorage`/`daysToFull` only in `manure-storage.ts` and `manure.ts`; no `scout*` tool reads `extendedSystems.manureStorage`. Windrow state (feedstock, turnCount, temperature, cured) is published by `manage_manure action:status` (`manure-storage.ts:104-113`) and turn-due alerts reach `observe-views.ts` via `manureAlerts`, but the field-scout path is absent.
- **Exact fix:** Add windrow turn-due/cured state to `scout_field` with `enablingTool: manage_manure`, or document the status action as the sole windrow read.
- **Symbol targets:** `tools/registry/manure-storage.ts#manureStorageToolEntries`; `tools/registry/scouting.ts`; `engine/manure-storage.ts#manureAlerts`.
- **Positive regression scenario:** Scouting a field beside a windrow due for a turn reports count/temperature and the `manage_manure` next tool.
- **Negative regression scenario:** A field with no windrow yields empty data rather than a fault.

### M-05 — Storage invariant hardcodes facility/windrow/haul caps [Low]

- **Evidence (source-verified):** `state/invariants-extra.ts#assertManureStorageState` uses literals `12/12/24` instead of `MAX_MANURE_FACILITIES`/`MAX_COMPOST_WINDROWS`/`MAX_MANURE_HAULS` (`manure-storage.ts:102-104`); no named-cap import exists there.
- **Exact fix:** Import and reference the named constants; add a windrow-feedstock vs facility-level mass reconciliation check.
- **Symbol targets:** `engine/state/invariants-extra.ts#assertManureStorageState`; `engine/manure-storage.ts#MAX_MANURE_FACILITIES`/`#MAX_COMPOST_WINDROWS`/`#MAX_MANURE_HAULS`.
- **Positive regression scenario:** A legal facility/windrow set passes the invariant on the next tick.
- **Negative regression scenario:** A forged oversized windrow is rejected before persistence.

### M-06 — Prompt identity premise is stale: windrows are not a storage kind [Low]

- **Evidence (source-verified):** `MANURE_STORAGE_KINDS` (`manure-storage.ts:85-89`) contains only pit/lagoon/stockpile; windrows are a separate bounded collection with their own cap `MAX_COMPOST_WINDROWS = 12` (`:103`) and `CompostWindrowRecord` (`:117+`). Turn/cure labour constants live at `:99-101`; species profiles in `manure-application.ts#MANURE_PROFILE_BANDS:37`; duty kinds in `waste-system.ts#WASTE_DUTY_REGULATIONS:552`. The prompt clause that all three tables load "compost windrow" is inaccurate.
- **Exact fix:** Name the windrow collection and its cap in facing docs/prompt; identify the species/duty tables separately.
- **Symbol targets:** `engine/manure-storage.ts#MAX_COMPOST_WINDROWS`/`#CompostWindrowRecord`/`#COMPOST_TURNS_REQUIRED`/`#COMPOST_CURE_DAYS`; `engine/manure-application.ts#MANURE_PROFILE_BANDS`; `engine/waste-system.ts#WASTE_DUTY_REGULATIONS`.
- **Positive regression scenario:** An agent builds and turns a windrow through `manage_manure` rather than seeking a nonexistent storage kind.
- **Negative regression scenario:** A caller-supplied nutrient value is ignored; state-derived `applySoilAmendment` governs.

## Resolved since the prior audit

- **Night generation path live.** Closed by `src/farmbench/engine/finance-system.ts`; manure generation posts at Night.
- **Guardrail helpers live.** Closed by `waste-system.ts#manureStorageSafe + manure-storage.ts#manureReconciliation`; called by advanceManureStorageNight, daysToFull, manureAlerts, status and apply_manure.
- **Single generation authority with labelled estimators.** Closed by `manure-management.ts generation writers`; one authority, labelled estimators.
- **Facility condition decays.** Closed by `finance/household-night.ts MANURE_FACILITY_MONTHLY_WEAR_PCT + structuresWearNight`; conditionPct decays and NAV prices condition.
- **MMP filing invariant relaxed.** Closed by `manure-invariants.ts Array.isArray check`; storage-driven filings no longer trip the invariant.
- **Construction-review notice maps to file_report.** Closed by `observe-alerts.ts#noticeEnablingTool`; the enabling tool resolves for both review codes.
- **Setbacks / winter gates live.** Closed by `manure-application.ts / agronomy.ts gates`; application setback and winter gates are consumed.
- **Calibrated winter compost gate.** Closed by `agronomy.ts#applyFinishedCompost`; profile, variance and winter assessment derive from live weather.

No source, test, catalog, config, prompt or `lat.md/` file was modified during this renewal.
