# Findings and fixes — crops-only farmer

Ranked by severity. Counts (original): **Critical 0 · High 0 · Medium 0 · Low 2.** After enhancement: Critical 0 · High 1 · Medium 0 · Low 2 (NEW-01 added).

No core-loop defect was proven in this bounded source pass; the two items below are localized documentation/constant drift. Absence of a proven defect is not proof of runtime success.

---

## CRO-A — Design-doc references in the audit contract point at archived files

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` are absent; content lives in `latest_plans/archive/`.
- **Why:** Following the prompt literally yields missing reads and risks treating archived status as current truth.
- **Fix:** Restore current versions under `lat.md/` or update the prompt reference list and mark the archive historical.
- **Positive regression:** Every prompt-named path resolves.
- **Negative regression:** A link checker flags the missing path.
- Re-verified: current `lat.md/` listing contains none of `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` (source-verified filesystem).

---

## CRO-B — Dryer per-call cap documents a window-hours derivation it does not use

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/drying.ts#MAX_DRYER_BUSHELS_PER_CALL` (`:64-65`)
- **Why:** The comment says the ceiling is "default window hours x provisional hourly throughput", but the code is `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR * 10` with a literal `10`. If the default dryer window ever changes, the published cap and its explanation silently diverge.
- **Fix:** Introduce a `DEFAULT_DRYER_WINDOW_HOURS = 10` constant and derive the cap from it, or correct the comment to state the literal 10-hour basis.
- **Positive regression:** Changing the window constant changes the cap and the comment remains true.
- **Negative regression:** A test asserts `MAX_DRYER_BUSHELS_PER_CALL === PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR * DEFAULT_DRYER_WINDOW_HOURS`.
- Re-verified: `engine/drying.ts:62-65` - the comment still says "default window hours x provisional hourly throughput" while the code multiplies by the literal `10` (source-verified).

---

## New findings (enhancement pass)

## NEW-01 (High) — zoned grain harvest bypasses moisture, dockage, quality and nutrient settlement and mints a non-year-unique lot id

- **Severity:** High (economically exploitable; advertised zoning capability settles wrongly).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/crop-zone-commit.ts` (harvest branch, `:433-578`, `harvestZone` call `:488-500`, inventory append `:537-556`); `src/farmbench/engine/crop-zones.ts#harvestZone` (`:991-1216`, moisture/test weight `:1089-1092`, lot id `:1131`); whole-field contrast `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` and `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`.
- **Why:** the zoned harvest commit passes only a reference price (plus a flower overlay). `harvestZone` therefore reads `input.moisturePct ?? null`, `input.combineLossPct ?? 0` and a test weight estimated from cumulative quality, so a wet zoned grain lot is graded at the 13.5% assumption, carries no moisture, pays no combine loss and skips drying cost, sprout/DON checks, straw and nutrient export. The lot id `L-<field>-<zone>-<crop>[-cutN]` has no year or sequence, and the commit appends it to inventory with no duplicate-id check, so a second year harvest can append a second lot with the same id. This is the shared zoned-harvest root cause also reported under SBA-01/WW-C02/CAN-01/SUF-01 in the entity audits; fix it once in the shared helper rather than per report.
- **Fix:** route the zoned grain path through the same harvest settlement helper as the whole-field path (engine-derived moisture via `estimateFieldHarvestMoisturePct`, combine loss, grade/refusal overlay, nutrient export and straw), keeping the flower quality overlay as an injected branch; derive the lot id from a persisted year/sequence counter and reject duplicate ids before appending.
- **Positive regression:** wet zoned grain is docked and needs drying, identical to whole-field.
- **Negative regression:** flower zoned cuts are unchanged; dry grain settles at the same value as the whole-field path; no duplicate inventory id across years.

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| CRO-A | Confirmed (Low) |
| CRO-B | Confirmed (Low) |
| NEW-01 | New (High) |

Confirmed 2 · Corrected 0 · Invalidated 0 · New 1. No original finding was invalidated; none was runtime-probed (fixed setup: seed 42, `realism_v1`, "standard diversified farm", 365 days - runtime not re-probed).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ZONED-SETTLE` - Zoned harvest settles moisture/grade/combine/storage/straw/nutrients like whole-field. Source: `engine/crop-zones.ts; engine/crop-zone-commit.ts; engine/crop-completion.ts`. Test: `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
