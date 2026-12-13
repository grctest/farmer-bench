# Findings and fixes - manure pit

Evidence base: current source; no runtime probe was performed. Statuses re-derived from today's code.

## Open findings

### MNP-PIT-01 - `manage_manure` provider schema omits required handler arguments (High)

- **Where:** `src/farmbench/tools/registry/manure-storage.ts:85-90` (entry with no `inputSchema`); `src/farmbench/tools/input-schema-fallbacks.ts` (recorded keys for `manage_manure`: `action, facilityId, facility_id, kind, capacityKg, kg, distanceKm, feedstockKg, windrowId, windrow_id, fieldId, field_id`); `src/farmbench/tools/registry.ts#fallbackInputSchema` (390-420) and `#mutationToolArgKeys` (347-368).
- **Symptom:** For schema-less mutation tools the provider schema keeps only keys whose words appear in the tool description. `manage_manure`'s description names facility/windrow/compost/manure but not `kind`, `capacityKg`, `kg`, `distanceKm`, `feedstockKg` or `fieldId`, so the exported schema for a native caller reduces to roughly `action`, `facilityId`, `windrowId`, `dry_run`. The handler needs the dropped keys for `register` (`kind`, `capacityKg`), `haul`/`sell` (`kg`, `distanceKm`), `pile` (`feedstockKg`) and `apply` (`fieldId`).
- **Why it matters:** the only manure-storage tool cannot express its primary actions through the advertised contract; an agent following the schema cannot register a facility, haul, build a windrow or apply compost.
- **Fix:** give the `manage_manure` entry a hand-written closed `inputSchema` covering the action-specific arguments (like `convert_field_to_energy`), or extend its description to name every argument and add `manage_manure` to `REQUIRED_TOOL_ARGS` with per-action alternatives in `src/farmbench/tools/registry.ts`.
- **Regression:**
  - Positive: `exportToolSchemas()` for `manage_manure` contains `kind`, `capacityKg`, `kg`, `distanceKm`, `feedstockKg`, `windrowId`, `fieldId`/`field_id`, and a register + haul + pile + apply sequence succeeds from schema-declared args.
  - Negative: a call with an unknown key is still `VALIDATION_ERROR` at the boundary, and `ignoredArgPolicyReport()` stays clean.

### MNP-PIT-02 - Overflow is fined once per episode, not per Night (Medium)

- **Where:** `src/farmbench/engine/manure-storage.ts:571-624` (`manureOverflowMarks`, fine at `:592-598`, mark clear only below 90% at `:617-622`).
- **Symptom:** On the first overflow Night each full facility posts the 12,000c fine and is marked. The mark persists while the pit stays at or near capacity, so a pit left full for the rest of the season incurs no further fine (and no pollution liability for the destroyed mass). Avoiding a haul costs one fine.
- **Why it matters:** ongoing overflow is economically exploitable and the environmental consequence is under-priced.
- **Fix:** charge per Night over capacity (or per kg overflowed) instead of per episode; keep the mark only for notice/alert de-duplication. Pair it with the liability posting in MNP-PIT-04.
- **Regression:**
  - Positive: a pit held over capacity for 30 Nights posts 30 fines (or a per-kg total) and a liability record.
  - Negative: a pit that is hauled below the freeboard threshold clears the mark and is not double-fined on the same Night.

### MNP-PIT-03 - Turn labour is deferred and double-counted (Medium)

- **Where:** `src/farmbench/engine/manure-storage.ts#turnCompost` (`:935-981`, `costCents: 0` at `:976-978`); cure labour at `:645-675`; owner-hour gate at `src/farmbench/tools/registry/manure-storage.ts:37-78`, `:242-256`.
- **Symptom:** Each turn records `COMPOST_TURN_LABOUR_HOURS` but reports zero cost. The cure Night charges cash for the *accumulated* hours (turns plus cure) at `COMPOST_LABOUR_CENTS_PER_HOUR`. The same turn hours are also charged as owner-hour capacity by the tool. A windrow that never cures never has its turn labour charged as cash, and a cured one is charged twice in two different resources.
- **Why it matters:** the reported cost is wrong, the labour is not settled at the action, and the same hour is counted twice.
- **Fix:** charge turn labour at turn time (cash or an explicit labour accrual) and exclude it from the cure charge, or drop the owner-hour capacity charge for the same hours; report `labourCostCents` honestly from `turnCompost`.
- **Regression:**
  - Positive: a 3-turn + cure windrow totals exactly `(3 x 1.5 + 2) x rate` once across the ledger and the wellbeing counter.
  - Negative: an uncured windrow still has its 3 turn hours charged exactly once, and no cure posting occurs.

### MNP-PIT-04 - Overflow loss carries no liability and no enabling tool (Low)

- **Where:** `manure-storage.ts:577-616` (`clampLossKg`, fine, notice).
- **Symptom:** Excess manure is removed from the herd pool and recorded as `clampLossKg`, but the only consequence is the flat fine and a plain notice with no `enablingTool`. There is no `pollutionLiabilityCents` posting and no violation record for the lost mass.
- **Fix:** post a waste/soil-water liability proportional to the overflow (reuse `waste-system.ts#pollutionLiabilityCents`), record a violation, and add `enablingTool: 'manage_manure'` to the notice.
- **Regression:**
  - Positive: an overflow posts the fine plus a per-kg liability and a violation with the enabling tool.
  - Negative: no overflow, no fine and no liability.

### MNP-PIT-05 - Prompt premise conflates three distinct tables (Low)

- **Where:** `MANURE_STORAGE_KINDS` (`manure-storage.ts:89-93`), `WASTE_DUTY_REGULATIONS` (`waste-system.ts:787-839`, keyed by waste duty, one `manure_storage` row), `MANURE_PROFILE_BANDS` (`manure-application.ts`, keyed by species/profile).
- **Symptom:** The prompt asks to verify that all three load `pit`; they are different authorities and only the first is per-storage-kind. The correct per-kind values are `MANURE_STORAGE_KINDS.pit.overflowFineCents = 12_000` and `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.pit = 1.2`.
- **Fix:** none in source; record the correction in the audit (and, if a project document repeats it, in `lat.md/` - not editable in this batch).
- **Regression:**
  - Positive: a test documents each table's key domain.
  - Negative: a test fails if a future change adds a storage kind to `WASTE_DUTY_REGULATIONS` or a species to `MANURE_STORAGE_KINDS`.

## Re-derived as resolved in current source (not open)

| Prior item | Current evidence |
|---|---|
| Night path not live | `advanceManureStorageNight` is called from `finance-system.ts:198`. |
| Facility condition does not decay | `structuresWearNight` lowers manure facility condition monthly (`structure-wear-night.ts:42-48`); NAV prices `cost x condition`. |
| No field-scout read of fill/days-to-full (M-04) | `manureReadinessObservation` publishes per-facility `fillPct`/`daysToFull` (`observe.ts:3246-3251`). |
| Construction-review notice not actionable | The MMP alert names `file_report` (`manure-storage.ts:1221-1245`); the review penalty is posted by `sweepMmpDeadlines` in the lending Night. |
| Setback/winter gates not live | `apply_manure` runs both gates and records violations (`registry/manure.ts` stage 5 evidence). |

## Notes that are not defects

- Haul history is retained across years; the invariant bounds it at `24 x (year+1)` (`manure-invariants.ts:346-347`). It is history, not an unbounded leak.
- A large registered design capacity legitimately raises animal units and therefore MMP/construction-review obligations; it is priced at registration and does not mint cash.
