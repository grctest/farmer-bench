# Findings and fixes — manure lagoon (`lagoon`)

Ranking: Critical 0, High 0, Medium 1, Low 2. Source-only; every finding **source-verified**; none runtime-probed. No source, test, catalog, config or `lat.md/` file modified.

## Open findings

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

## Now-fixed items (all source-verified)

- **FIXED — Night path and guardrail helpers live.** `finance-system.ts:53,147`; `manureStorageSafe` at `manure-storage.ts:1061`/`tools/manure.ts:595`; `manureReconciliation` at `manure-storage.ts:511,630,1076`.
- **FIXED — Single generation authority with labelled estimators.** `manure-storage.ts:510-511,614-620`; status labels at `tools/manure-storage.ts:76-84`.
- **FIXED — Facility condition decay.** `finance/household-night.ts:40-52`.
- **FIXED — MMP filing invariant relaxed.** `state/manure-invariants.ts:190-215` no longer requires non-empty `facilityInstanceIds`.
- **FIXED — Construction-review notice enabling tool.** `observe-alerts.ts:2310-2311` maps both codes to `file_report`; `compliance.ts:503` sets the 1,000 AU threshold and `recordConstructionReview` is live in `sweepMmpDeadlines`.
- **FIXED — Setbacks and winter variance.** `manure-application.ts#manureSetbackCheck:630`/`#manureWinterSpreadAssessment:205`/`#manureVarianceActive`.

No runtime path was probed.
