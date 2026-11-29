# Findings and fixes — manure stockpile (`stockpile`)

Ranking: Critical 0, High 0, Medium 1, Low 2. Source-only; every finding **source-verified**; none runtime-probed. No source, test, catalog, config or `lat.md/` file modified.

## Open findings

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

## Now-fixed items (all source-verified)

- **FIXED — Night path and guardrail helpers live.** `finance-system.ts:53,147`; `manureStorageSafe` at `manure-storage.ts:1061`/`tools/manure.ts:595`; `manureReconciliation` at `manure-storage.ts:511,630,1076`.
- **FIXED — Single generation authority with labelled estimators.** `:510-511,614-620`; status labels at `tools/manure-storage.ts:76-84`.
- **FIXED — Facility condition decay.** `finance/household-night.ts:40-52`.
- **FIXED — MMP filing invariant relaxed.** `state/manure-invariants.ts:190-215`.
- **FIXED — Construction-review notice enabling tool.** `observe-alerts.ts:2310-2311`.
- **FIXED — Setbacks and winter variance.** `manure-application.ts#manureSetbackCheck:630`/`#manureWinterSpreadAssessment:205`/`#manureVarianceActive`.

No runtime path was probed.
