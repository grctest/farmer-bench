# Findings and fixes - manure lagoon

Evidence base: current source; no runtime probe was performed. Statuses re-derived from today's code.

## Open findings

### MNP-LAG-01 - `manage_manure` provider schema omits required handler arguments (High)

- **Where:** `src/farmbench/tools/registry/manure-storage.ts:85-90` (no `inputSchema`); recorded keys in `src/farmbench/tools/input-schema-fallbacks.ts` (`manage_manure`: `action, facilityId, facility_id, kind, capacityKg, kg, distanceKm, feedstockKg, windrowId, windrow_id, fieldId, field_id`); `src/farmbench/tools/registry.ts#fallbackInputSchema` (390-420) and `#mutationToolArgKeys` (347-368).
- **Symptom:** The description-based narrowing keeps only keys whose words appear in the description, dropping `kind`, `capacityKg`, `kg`, `distanceKm`, `feedstockKg` and `fieldId`. The handler needs them for `register`, `haul`/`sell`, `pile` and `apply`.
- **Fix:** hand-written closed schema on the `manage_manure` entry, or a description naming every argument plus `manage_manure` in `REQUIRED_TOOL_ARGS`.
- **Regression:** positive - the exported schema contains those keys and a register/haul/pile/apply sequence works from declared args; negative - unknown keys are still boundary-rejected and the ignored-arg policy report stays clean.

### MNP-LAG-02 - Overflow fined once per episode (Medium)

- **Where:** `src/farmbench/engine/manure-storage.ts:571-624` (fine `:592-598`, mark clear `:617-622`).
- **Symptom:** After the first 18,000c fine a full lagoon is marked and posts nothing further until it drops below 90% fill; leaving it full for the season costs one fine.
- **Fix:** charge per Night over capacity (or per kg), keeping the mark for notice de-duplication only.
- **Regression:** positive - 30 overflow Nights post 30 fines (or a per-kg total); negative - dropping below the freeboard threshold clears the mark with no same-Night double fine.

### MNP-LAG-03 - Turn labour deferred and double-counted (Medium)

- **Where:** `manure-storage.ts#turnCompost` (`:935-981`, `costCents: 0`), cure labour (`:645-675`), owner-hour charge (`src/farmbench/tools/registry/manure-storage.ts:37-78`, `:242-256`).
- **Symptom:** Turn hours are recorded but unpaid until cure; the cure then pays cash for turns + cure, while the same turn hours already consumed owner-hour capacity. An uncured windrow never has its turn labour charged.
- **Fix:** settle turn labour at turn time and exclude it from the cure charge (or drop the owner-hour charge), and report `labourCostCents` from `turnCompost`.
- **Regression:** positive - total labour equals `(turns x 1.5 + 2) x rate` exactly once; negative - an uncured windrow still charges its turn hours once, with no cure posting.

### MNP-LAG-04 - Overflow loss has no liability and no enabling tool (Low)

- **Where:** `manure-storage.ts:577-616`.
- **Symptom:** Clamped mass is removed and recorded in the ledger, but there is no pollution liability, no violation record, and the `MANURE_OVERFLOW` notice names no tool.
- **Fix:** post a per-kg liability through `waste-system.ts#pollutionLiabilityCents`, record a violation, and add `enablingTool: 'manage_manure'`.
- **Regression:** positive - an overflow posts the fine plus liability and a violation with the tool; negative - no overflow, no fine/liability.

### MNP-LAG-05 - Prompt premise conflates three tables (Low)

- **Where:** `MANURE_STORAGE_KINDS` (`manure-storage.ts:89-93`), `WASTE_DUTY_REGULATIONS` (`waste-system.ts:787-839`), `MANURE_PROFILE_BANDS` (`manure-application.ts`).
- **Symptom:** Only the first is per storage kind; the second is keyed by waste duty and the third by species/profile. The correct per-kind values are `lagoon.overflowFineCents = 18_000` and `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.lagoon = 0.8`.
- **Fix:** none in source; record the correction (documentation caveat).
- **Regression:** positive - a test documents each key domain; negative - a test fails if the domains are conflated again.

## Re-derived as resolved in current source (not open)

| Prior item | Current evidence |
|---|---|
| Night path not live | `finance-system.ts:198` calls `advanceManureStorageNight`. |
| Facility condition does not decay | `structure-wear-night.ts:42-48`; NAV prices condition. |
| No field read of fill/days-to-full (M-04) | `observe.ts:3246-3251`. |
| Construction-review notice not actionable | `manure:mmp_overdue` names `file_report`; `sweepMmpDeadlines` posts the review penalty in the lending Night. |
| Setback/winter gates not live | `apply_manure` runs both and records violations. |

## Notes that are not defects

- Haul history is retained and bounded at `24 x (year+1)` (`manure-invariants.ts:346-347`).
- Design capacity legitimately drives AU classification; it is priced at registration.
