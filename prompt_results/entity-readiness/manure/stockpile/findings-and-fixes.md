# Findings and fixes - manure stockpile

Evidence base: current source; no runtime probe was performed. Statuses re-derived from today's code.

## Open findings

### MNP-STK-01 - `manage_manure` provider schema omits required handler arguments (High)

- **Where:** `src/farmbench/tools/registry/manure-storage.ts:85-90` (no `inputSchema`); recorded keys in `src/farmbench/tools/input-schema-fallbacks.ts`; `src/farmbench/tools/registry.ts#fallbackInputSchema` (390-420) and `#mutationToolArgKeys` (347-368).
- **Symptom:** Description-based narrowing drops `kind`, `capacityKg`, `kg`, `distanceKm`, `feedstockKg`, `fieldId`; the handler needs them for `register`, `haul`/`sell`, `pile`, `apply`.
- **Fix:** hand-written closed schema, or name every argument in the description and add `manage_manure` to `REQUIRED_TOOL_ARGS`.
- **Regression:** positive - the exported schema contains those keys and the four actions work from declared args; negative - unknown keys stay boundary-rejected and the ignored-arg policy report stays clean.

### MNP-STK-02 - Overflow fined once per episode (Medium)

- **Where:** `manure-storage.ts:571-624` (fine `:592-598`, mark clear `:617-622`).
- **Symptom:** A full stockpile posts the 8,000c fine once and then nothing until it drops below 90% fill, so a season of overflow costs one fine.
- **Fix:** charge per Night over capacity (or per kg), keeping the mark only for notice de-duplication.
- **Regression:** positive - 30 overflow Nights post 30 fines (or a per-kg total); negative - dropping below the threshold clears the mark with no same-Night double fine.

### MNP-STK-03 - Turn labour deferred and double-counted (Medium)

- **Where:** `manure-storage.ts#turnCompost` (`:935-981`, `costCents: 0`), cure labour (`:645-675`), owner-hour charge (`tools/registry/manure-storage.ts:37-78`).
- **Symptom:** Turn hours are unpaid until cure; cure pays cash for turns + cure; the same turn hours also consumed owner-hour capacity. An uncured windrow never has its turn labour charged.
- **Fix:** settle turn labour at turn time and exclude it from cure (or drop the owner-hour charge); report `labourCostCents`.
- **Regression:** positive - total labour equals `(turns x 1.5 + 2) x rate` once; negative - an uncured windrow charges its turn hours once with no cure posting.

### MNP-STK-04 - Overflow loss has no liability and no enabling tool (Low)

- **Where:** `manure-storage.ts:577-616`.
- **Symptom:** Clamped mass is removed and recorded but carries no pollution liability, no violation, and the notice names no tool.
- **Fix:** post a per-kg liability through `waste-system.ts#pollutionLiabilityCents`, record a violation, add `enablingTool: 'manage_manure'`.
- **Regression:** positive - overflow posts fine + liability + violation with tool; negative - no overflow, no fine/liability.

### MNP-STK-05 - Prompt premise conflates three tables (Low)

- **Where:** `MANURE_STORAGE_KINDS` (`manure-storage.ts:89-93`), `WASTE_DUTY_REGULATIONS` (`waste-system.ts:787-839`), `MANURE_PROFILE_BANDS` (`manure-application.ts`).
- **Symptom:** Only the first is per storage kind; the second is keyed by waste duty, the third by species. Correct per-kind values: `stockpile.overflowFineCents = 8_000`, `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.stockpile = 0.4`.
- **Fix:** none in source; record the correction (documentation caveat).
- **Regression:** positive - a test documents each key domain; negative - a test fails if they are conflated again.

## Re-derived as resolved in current source (not open)

| Prior item | Current evidence |
|---|---|
| Night path not live | `finance-system.ts:198`. |
| Facility condition does not decay | `structure-wear-night.ts:42-48`; NAV prices condition. |
| No field read of fill/days-to-full (M-04) | `observe.ts:3246-3251`. |
| Construction-review notice not actionable | `manure:mmp_overdue` names `file_report`; `sweepMmpDeadlines` posts the penalty. |
| Setback/winter gates not live | `apply_manure` runs both and records violations. |

## Notes that are not defects

- Haul history is bounded at `24 x (year+1)` (`manure-invariants.ts:346-347`).
- Design capacity legitimately drives AU classification.
