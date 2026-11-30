# Findings and fixes — manure stockpile (`stockpile`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` only (2026-11-30). Open findings are **source-verified**; prior packs are **historical/committed-artifact**. No runtime provider, dispatcher probe, `bun test` or full suite was run. 3 finding(s) remain open; every previously-open finding now closed by current source is listed under **Resolved since the prior audit** with its exact closing symbol.

## Open findings (still present in current source)

### M-04 — No field-scout read of facility fill/days-to-full [Medium]

- **Evidence (source-verified):** A `tools/registry/` search finds `manureStorage`/`daysToFull` only in `manure-storage.ts` and `manure.ts`; no `scout*` tool reads `extendedSystems.manureStorage`. The sole facility read is `manage_manure action:status` (`manure-storage.ts:71-115`). Alerts reach observation through `observe-views.ts` (`manureAlerts`), so the gap is the field-scout path.
- **Exact fix:** Add facility fill/days-to-full to `scout_field` with `enablingTool: manage_manure`, or document `manage_manure action:status` as the sole facility read in `lat.md/environmental-systems.md`.
- **Symbol targets:** `tools/registry/manure-storage.ts#manureStorageToolEntries`; `tools/registry/scouting.ts`; `engine/manure-storage.ts#daysToFull`/`#manureAlerts`.
- **Positive regression scenario:** Scouting a field beside a near-full stockpile reports fill, days-to-full and the `manage_manure` next tool.
- **Negative regression scenario:** A field with no facility yields empty facility data rather than a fault.

### M-05 — Storage invariant hardcodes facility/windrow/haul caps [Low]

- **Evidence (source-verified):** `state/invariants-extra.ts#assertManureStorageState` uses literals `12/12/24` instead of `MAX_MANURE_FACILITIES`/`MAX_COMPOST_WINDROWS`/`MAX_MANURE_HAULS` (`manure-storage.ts:102-104`); no named-cap import exists there (caller search this session).
- **Exact fix:** Import and reference the named constants; add a feedstock-vs-facility mass reconciliation check.
- **Symbol targets:** `engine/state/invariants-extra.ts#assertManureStorageState`; `engine/manure-storage.ts#MAX_MANURE_FACILITIES`/`#MAX_COMPOST_WINDROWS`/`#MAX_MANURE_HAULS`.
- **Positive regression scenario:** A legal facility/windrow set passes the invariant on the next tick.
- **Negative regression scenario:** A forged oversized windrow is rejected before persistence.

### M-06 — Prompt identity premise is stale: facility, species and duty tables are distinct [Low]

- **Evidence (source-verified):** `MANURE_STORAGE_KINDS` (`manure-storage.ts:85-89`) is the stockpile pricing authority (8,000¢ overflow; capacity rate 0.4¢/kg at `:314`, the cheapest band). `MANURE_PROFILE_BANDS` (`manure-application.ts:37-66`) keys four species profiles; `WASTE_DUTY_REGULATIONS` (`waste-system.ts:552+`) keys duty kinds, not `stockpile`. Setback/winter rules live in `manure-application.ts`, not in the facility table.
- **Exact fix:** Name `MANURE_STORAGE_KINDS` as the stockpile authority in facing docs/prompt; identify the species and duty tables separately.
- **Symbol targets:** `engine/manure-storage.ts#MANURE_STORAGE_KINDS`/`#MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY`; `engine/manure-application.ts#MANURE_PROFILE_BANDS`/`#manureSetbackCheck`/`#manureWinterSpreadAssessment`; `engine/waste-system.ts#WASTE_DUTY_REGULATIONS`.
- **Positive regression scenario:** An agent queries `manage_manure action:status` for stockpile state and `apply_manure` for state-derived spread gates.
- **Negative regression scenario:** A caller-supplied nutrient value is ignored; only state-derived soil nutrients are used.

## Resolved since the prior audit

- **Night generation path live.** Closed by `src/farmbench/engine/finance-system.ts`; manure generation posts at Night.
- **Guardrail helpers live.** Closed by `waste-system.ts#manureStorageSafe + manure-storage.ts#manureReconciliation`; called by advanceManureStorageNight, daysToFull, manureAlerts, status and apply_manure.
- **Single generation authority with labelled estimators.** Closed by `manure-management.ts generation writers`; one authority, labelled estimators.
- **Facility condition decays.** Closed by `finance/household-night.ts MANURE_FACILITY_MONTHLY_WEAR_PCT + structuresWearNight`; conditionPct decays and NAV prices condition.
- **MMP filing invariant relaxed.** Closed by `manure-invariants.ts Array.isArray check`; storage-driven filings no longer trip the invariant.
- **Construction-review notice maps to file_report.** Closed by `observe-alerts.ts#noticeEnablingTool`; the enabling tool resolves for both review codes.
- **Setbacks / winter gates live.** Closed by `manure-application.ts / agronomy.ts gates`; application setback and winter gates are consumed.

No source, test, catalog, config, prompt or `lat.md/` file was modified during this renewal.
