# Findings and fixes - compost windrow

Evidence base: current source; no runtime probe was performed. Statuses re-derived from today's code.

## Open findings

### MNP-CMP-01 - `manage_manure` provider schema omits required handler arguments (High)

- **Where:** `src/farmbench/tools/registry/manure-storage.ts:85-90` (no `inputSchema`); recorded keys in `src/farmbench/tools/input-schema-fallbacks.ts`; `src/farmbench/tools/registry.ts#fallbackInputSchema` (390-420) and `#mutationToolArgKeys` (347-368).
- **Symptom:** Description-based narrowing keeps facility/windrow-ish keys but drops `feedstockKg` and `fieldId`/`field_id` (and `kg`, `distanceKm`, `kind`, `capacityKg`), which the `pile` and `apply` actions require. A native caller following the exported schema cannot build a windrow or apply it to a field.
- **Fix:** hand-written closed schema for `manage_manure`, or a description naming every argument plus `manage_manure` in `REQUIRED_TOOL_ARGS`.
- **Regression:** positive - the exported schema contains `feedstockKg` and `fieldId`/`field_id`, and a pile -> 3 turns -> cure -> apply sequence works from declared args; negative - unknown keys remain boundary-rejected and the ignored-arg policy report stays clean.

### MNP-CMP-02 - Turn labour deferred and double-counted (Medium)

- **Where:** `manure-storage.ts#turnCompost` (`:935-981`, `costCents: 0` at `:976-978`), cure labour (`:652-667`), owner-hour charge (`src/farmbench/tools/registry/manure-storage.ts:37-78`, `:242-256`).
- **Symptom:** Each turn records 1.5 h but reports zero cost; the cure pays cash for turns + cure; the turn hours also consumed owner-hour capacity. An uncured windrow never has its turn labour charged.
- **Fix:** settle turn labour at turn time and exclude it from the cure charge (or drop the owner-hour charge), and report `labourCostCents`.
- **Regression:** positive - total labour equals `(turns x 1.5 + 2) x rate` exactly once; negative - an uncured windrow still charges its 3 turn hours once with no cure posting.

### MNP-CMP-03 - Host-facility overflow is under-priced (Low)

- **Where:** `manure-storage.ts:577-616` (shared with the storage-kind audits).
- **Symptom:** Clamped overflow mass is destroyed with a one-off fine; no liability, no violation, no enabling tool on the notice; the mark suppresses further fines while full.
- **Fix:** per-Night or per-kg fine, a pollution liability posting, a violation record and `enablingTool: 'manage_manure'`.
- **Regression:** positive - sustained overflow posts repeated fines and a liability; negative - no overflow posts nothing and the mark clears below freeboard.

### MNP-CMP-04 - Cure labour posts without a cash check (Low)

- **Where:** `manure-storage.ts:652-667`.
- **Symptom:** The automatic Night cure debits `labor` and credits `cash` for accumulated hours even when cash cannot cover it, pushing the farm into overdraft without an agent action. It is not a mint (the ledger balances and the operating line absorbs it), but it is an involuntary charge.
- **Fix:** cap the posting at available cash and accrue the rest as a payable (or refuse to cure until paid), reusing the uncovered-obligation path (`src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`).
- **Regression:** positive - with no cash, the cure records a payable instead of a negative cash balance; negative - with cash, the cure pays exactly `hours x rate` once.

### MNP-CMP-05 - Prompt premise: `compost windrow` is not a storage kind (Low)

- **Where:** `MANURE_STORAGE_KINDS` (`manure-storage.ts:89-93`), `CompostWindrowRecord` (`:125-147`), `MAX_COMPOST_WINDROWS` (`:111`).
- **Symptom:** The prompt asks to verify the three tables load `compost windrow`; the storage-kind table has only pit/lagoon/stockpile. Windrows are a separate bounded collection attached to a facility.
- **Fix:** none in source; record the correction (documentation caveat).
- **Regression:** positive - a test documents that windrows are not a storage kind; negative - a test fails if a storage kind is added without updating the compost audit.

## Re-derived as resolved in current source (not open)

| Prior item | Current evidence |
|---|---|
| Night path not live | `finance-system.ts:198` calls `advanceManureStorageNight`, which cures windrows. |
| No field read of fill/days-to-full (M-04) | `observe.ts:3246-3251`. |
| Construction-review notice not actionable | `manure:mmp_overdue` names `file_report`; `sweepMmpDeadlines` posts the penalty. |
| Setback/winter gates not live for compost | `applyFinishedCompost` runs `applySoilAmendment`, `manureSetbackCheck` and the winter assessment (`manure-storage.ts:1005-1112`). |
| Turn/cure labour never charged or gated (M-07) | Partially resolved: cure labour is charged and the tool gates owner hours, but the turn charge is deferred and double-counted (MNP-CMP-02). |

## Notes that are not defects

- Windrow ids derive from the cumulative feedstock ledger and the active suffix, so applied windrows do not reuse ids (`manure-storage.ts:886-895`).
- Finished compost application is priced as a market amendment; that is the declared cost model of the shared path.
