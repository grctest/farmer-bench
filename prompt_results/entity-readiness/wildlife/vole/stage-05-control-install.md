# Stage 5 — Control installation (`rodent_control` for `vole`)

Verdict: **fully functional** (source-verified), with one Low documentation/alias
drift (WLD-VOL-05) and the stage-3 economics caveat.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Result |
| --- | --- | --- | --- |
| Control published with cost/efficacy/duration/habituation | `wildlife.ts#WILDLIFE_CONTROLS.rodent_control` (lines 122–130): `targetIds:['vole']`, `costCentsPerAcre:1400`, `efficacy:0.62`, `persistenceDays:60`, `habituationPerDay:0.002`; exposed via `wildlifeControlCatalogue` (171–189) and `observe.ts` 630–638 | source-verified | Pass |
| Published cost is charged | `wildlife.ts#installWildlifeControl` lines 684–687: `costCents = max(1, round(field.acres * 1400))`; ledger debit `crop_protection` / credit `cash` (715–727); `finance.cashCents = accountBalanceCents(ledger,'cash')` (743–746) | source-verified | Pass |
| Four-control cap enforced | lines 675–683 filter to active controls, refuse `DUPLICATE_CONTROL` and `RECORD_CAP_EXCEEDED` before posting | source-verified | Pass |
| Habituation and duration are live | `wildlife.ts#controlEfficacy` (272–291): expired when `elapsed > persistenceDays`, decays `efficacy - elapsed*habituationPerDay`, rounded 3 dp, floored at 0 | source-verified | Pass |
| Control genuinely suppresses `vole` in the damage math | `wildlife.ts#wildlifeDamageRemainingForSpecies` (410–429) iterates `field.wildlife.controls`, matches `targetIds` and uses `controlEfficacy`; consumed by `wildlifeFieldFactor` line 524 | source-verified | Pass |
| Target-only (a bird net cannot claim `vole` payback) | `wildlife.ts#targetObservedPressure` (296–306) and `wildlifeTreatmentDecision` targets filter (357–359); comment lines 293–295 | source-verified | Pass |
| Idempotency / duplicate guard | duplicate *active* control of same id refused `DUPLICATE_CONTROL` (678–680); new id from `uniquePrefixedId('WC', taken)` over all fields (706–711) | source-verified | Pass |
| Default economic payback enforced in the public tool | `registry/wildlife.ts` line 160 `requireEconomicPayback: input['advisoryOnly'] !== true`; tool description lines 138–139; `advisoryOnly` declared in schema (140–146) | source-verified | Pass |
| `enforcePayback` advertised but silently ignored | `input-schema-fallbacks.ts` lines 112–117 lists `enforcePayback`/`enforce_payback`; `COMMON_TOOL_ARG_KEYS` (1202–1203) and generated alias map (`registry-types.ts` 233–262) mirror it; handler reads only `advisoryOnly` and does not echo `enforcePayback` in `ignoredArgs` (registry/wildlife.ts 147–177) | source-verified | **Finding WLD-VOL-05 (Low)** |
| No owner-hour cost for installing a control | `WILDLIFE_CONTROLS` has no owner-hour field and `installWildlifeControl` posts no `workedHoursToday`; no design doc claims install owner hours | source-verified | N/A (not a defect) |

## Complete trace

- **Public tool/action and exact schema:** `install_wildlife_control` at order 91.2,
  phase `M/A/E`, domain `field_work`; closed schema from
  `schemaWithExtraArgs` includes `fieldId`, `field_id`, `controlId`, `control_id`,
  `advisoryOnly`, `advisory_only`, `enforcePayback`, `enforce_payback`, common keys
  and `action`. No `REQUIRED_TOOL_ARGS` alternative is declared (checked in
  `registry.ts`); missing ids fail in-handler as `UNKNOWN_PRODUCT`/`UNKNOWN_FIELD`.
- **Registration and availability predicate:** single entry in `wildlifeToolEntries`;
  `TOOL_BY_NAME` duplicate guard; phase gate `M/A/E`; no domain prerequisite.
- **Handler:** `registry/wildlife.ts#install_wildlife_control.invoke` (147–177).
- **Engine mutation:** `wildlife.ts#installWildlifeControl` posts the ledger entry,
  appends `WildlifeControlRecord`, preserves observations, recomputes cash.
- **Scheduler/Night caller:** no work order; efficacy is derived from clock on every
  agronomy tick, so expiry/habituation take effect without a Night job.
- **Persisted state and invariants:** `field.wildlife.controls[]`; caps and valid
  control ids/days checked by `invariants-extra.ts` lines 566–583.
- **Observation/alert:** result data returns `controlId`, `acres`, `economicThreshold`,
  `preventableLossCentsPerAcre`, `netBenefitCentsPerAcre`, `preventableLossCents`,
  `netBenefitCents`, `economicPayback`, `economicPaybackAdvisoryOnly`, and the full
  `controlCatalogue` (748–763); `get_wildlife_status` reports active controls with
  remaining efficacy (252–280).
- **Ledger/NAV settlement:** `crop_protection` debit / `cash` credit once per install
  (no double-post key needed because duplicate active controls are refused before the
  post; an expired control of the same id may be replaced and posted again, which is
  a new purchase).
- **Exact source symbols:** `WILDLIFE_CONTROLS.rodent_control`,
  `installWildlifeControl`, `controlEfficacy`, `wildlifeDamageRemainingForSpecies`,
  `targetObservedPressure`, `wildlifeTreatmentDecision`, `uniquePrefixedId`,
  `postLedgerEntry`, `accountBalanceCents`.
- **Evidence class:** **source-verified**.
