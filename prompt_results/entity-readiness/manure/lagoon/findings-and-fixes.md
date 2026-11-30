# Findings and fixes — manure lagoon (`lagoon`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` only (2026-11-30). Open findings are **source-verified**; prior packs are **historical/committed-artifact**. No runtime provider, dispatcher probe, `bun test` or full suite was run. 3 finding(s) remain open; every previously-open finding now closed by current source is listed under **Resolved since the prior audit** with its exact closing symbol.

## Open findings (still present in current source)

### M-04 — No field-scout read of facility fill/days-to-full [Medium]

- **Evidence (source-verified):** `manureStorage`/`daysToFull` appear only in `tools/registry/manure-storage.ts` and `tools/registry/manure.ts` under a `tools/registry/` search; no `scout*` tool reads `extendedSystems.manureStorage`. The only facility read is `manage_manure action:status` (`manure-storage.ts:71-115`). Alerts do surface through `observe-views.ts` (`manureAlerts`), so this is a field-scout path gap, not an observation gap.
- **Exact fix:** Add facility fill/days-to-full to `scout_field` with `enablingTool: manage_manure`, or document `manage_manure action:status` as the sole facility read in `lat.md/environmental-systems.md`.
- **Symbol targets:** `tools/registry/manure-storage.ts#manureStorageToolEntries`; `tools/registry/scouting.ts`; `engine/manure-storage.ts#daysToFull`/`#manureAlerts`.
- **Positive regression scenario:** Scouting a field beside a near-full lagoon reports fill, days-to-full and the `manage_manure` next tool.
- **Negative regression scenario:** A field with no facility yields empty facility data rather than a fault.

### M-05 — Storage invariant hardcodes facility/windrow/haul caps [Low]

- **Evidence (source-verified):** `state/invariants-extra.ts#assertManureStorageState` uses literals `12/12/24` instead of `MAX_MANURE_FACILITIES`/`MAX_COMPOST_WINDROWS`/`MAX_MANURE_HAULS` (`manure-storage.ts:102-104`); no named-cap import exists in `invariants-extra.ts` (caller search this session).
- **Exact fix:** Import the named constants and reference them; add a feedstock-vs-facility mass reconciliation check.
- **Symbol targets:** `engine/state/invariants-extra.ts#assertManureStorageState`; `engine/manure-storage.ts#MAX_MANURE_FACILITIES`/`#MAX_COMPOST_WINDROWS`/`#MAX_MANURE_HAULS`.
- **Positive regression scenario:** A legal facility/windrow set passes the invariant on the next tick.
- **Negative regression scenario:** A forged oversized windrow is rejected before persistence.

### M-06 — Prompt identity premise is stale: facility, species and duty tables are distinct [Low]

- **Evidence (source-verified):** `MANURE_STORAGE_KINDS` (`manure-storage.ts:85-89`) is the lagoon pricing authority (18,000¢ overflow; capacity rate 0.8¢/kg at `:313`). `MANURE_PROFILE_BANDS` (`manure-application.ts:37-66`) keys four species profiles; `WASTE_DUTY_REGULATIONS` (`waste-system.ts:552+`) keys duty kinds (`manure_storage`), not `lagoon`. Construction review lives in `compliance.ts#CONSTRUCTION_REVIEW_AU_THRESHOLD:503`, not the manure tables.
- **Exact fix:** In facing docs/prompt, name `MANURE_STORAGE_KINDS` as the lagoon authority, `MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS` as separate tables, and `compliance.ts` as the construction-review authority.
- **Symbol targets:** `engine/manure-storage.ts#MANURE_STORAGE_KINDS`/`#MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY`; `engine/manure-application.ts#MANURE_PROFILE_BANDS`; `engine/waste-system.ts#WASTE_DUTY_REGULATIONS`; `engine/compliance.ts#CONSTRUCTION_REVIEW_AU_THRESHOLD`.
- **Positive regression scenario:** An agent queries `manage_manure action:status` for lagoon state and a construction-review notice for the 1,000 AU duty.
- **Negative regression scenario:** A caller-supplied nutrient or audit value is ignored; state-derived values govern settlement.

## Resolved since the prior audit

- **Night generation path live.** Closed by `src/farmbench/engine/finance-system.ts`; manure generation posts at Night.
- **Guardrail helpers live.** Closed by `waste-system.ts#manureStorageSafe + manure-storage.ts#manureReconciliation`; called by advanceManureStorageNight, daysToFull, manureAlerts, status and apply_manure.
- **Single generation authority with labelled estimators.** Closed by `manure-management.ts generation writers`; one authority, labelled estimators.
- **Facility condition decays.** Closed by `finance/household-night.ts MANURE_FACILITY_MONTHLY_WEAR_PCT + structuresWearNight`; conditionPct decays and NAV prices condition.
- **MMP filing invariant relaxed.** Closed by `manure-invariants.ts Array.isArray check`; storage-driven filings no longer trip the invariant.
- **Construction-review notice maps to file_report.** Closed by `observe-alerts.ts#noticeEnablingTool`; the enabling tool resolves for both review codes.
- **Setbacks / winter gates live.** Closed by `manure-application.ts / agronomy.ts gates`; application setback and winter gates are consumed.

No source, test, catalog, config, prompt or `lat.md/` file was modified during this renewal.
