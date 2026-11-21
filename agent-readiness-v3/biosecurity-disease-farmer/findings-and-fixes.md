# Findings and fixes — Biosecurity and Reportable-Disease Farmer

Severity-ranked findings from this fresh v3 audit. All statuses are relative to the current implementation; this is a NEW scenario (no v1/v2 folder), so no prior finding is carried forward except the cross-persona "still-open" profitability context.

## BIOS-1 — Critical — NEW — Duplicate standstill notice ids crash the next tick

**Evidence (seed-1).** Two `manage_livestock action=report_disease pathogen=foot_and_mouth` calls on day 1 both returned OK and produced `["NOTICE-STANDSTILL-H-001-0-1","NOTICE-STANDSTILL-H-001-0-1"]`; the next `end_phase` threw `TypeError: state contains duplicate notice IDs` at `src/farmbench/engine/state/invariants.ts#assertUniqueIds:821-844` via `runTick`.

**Cause.** `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup:335` builds `NOTICE-STANDSTILL-${herd.id}-${yearIndex}-${day}` deterministically; the depopulation notice at `:448` has the same shape. `src/farmbench/core/ids.ts#uniqueNoticeId:116` exists and is used elsewhere but not here.

**Fix.** Use `uniqueNoticeId(state, 'NOTICE-STANDSTILL')` / `uniqueNoticeId(state, 'NOTICE-DEPOP')` for both notices, and add a regression test that reports and depopulates twice in one day and ends the phase without throwing.

## BIOS-2 — High — NEW — Natural outbreaks are not notifiable and cannot be indemnified

**Evidence (seed-1).** `report_disease pathogen=respiratory` returned `VALIDATION_ERROR: "respiratory is not a reportable pathogen"` with the eight allowed names; `HERD_PATHOGENS = ['respiratory','enteric','mastitis','lameness']` (`src/farmbench/engine/livestock-disease.ts:8-13`, picked at `:75-78`) is disjoint from `REPORTABLE_PATHOGENS` (`src/farmbench/engine/livestock-reportable.ts:15-24`).

**Cause.** The Night disease path and the reportable/standstill/depopulation path use separate taxonomies. `orderStandstill` accepts only the reportable list, and `depopulationPlan` requires `standstillStatus(herd).reportable` (`src/farmbench/engine/livestock-reportable.ts:143-153`).

**Fix.** Add a notifiable classification to natural pathogens (e.g. `severity`/pathogen-driven mapping in `src/farmbench/engine/livestock-reportable.ts`), let `reportDiseaseFollowup` accept the live `herd.disease.pathogen` with an explicit reportable outcome, and let `depopulationPlan` use that classification. Only then can a real outbreak be reported and indemnified.

## BIOS-3 — High — NEW — `cull_livestock` bypasses quarantine and arrival standstill

**Evidence (seed-1).** After a `foot_and_mouth` standstill, `cull_livestock herdId=H-001 headCount=5` returned OK and removed 5 head at 120 cents/head; on a day-0 purchased H-002, `cull_livestock headCount=2` returned OK while `manage_livestock action=sell` returned `STANDSTILL_BLOCK (daysRemaining: 6)`.

**Cause.** `src/farmbench/tools/registry/animal-care.ts#cull` only calls `saleGateForHerd` (`:627-635`), which is withdrawal-only (`src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd:1165-1283`). `process_livestock` (`:826-841`) likewise. `sell_product` checks quarantine (`src/farmbench/tools/livestock/registry-livestock-sales.ts:364-374`), `send_to_processing` checks quarantine (`src/farmbench/tools/registry/markets.ts:1398-1408`), and only `sellLivestock` checks arrival (`src/farmbench/tools/livestock/registry-livestock.ts:1248-1262`). `cull_livestock` also executes in reflection while the other sale tools are `PHASE_NOT_ALLOWED`.

**Fix.** Add `quarantined` and `arrivalBlocked` codes to `saleGateForHerd` using `herdQuarantined` and `arrivalStandstill`, call the unified gate from all four sale paths, and phase-gate `cull_livestock` to `M/A/E`.

## BIOS-4 — High — NEW — Caller-controlled indemnity rate mints full herd value

**Evidence (seed-1).** Default depop: 8000 cents removed -> 4000 cents indemnity. `indemnityRate: 1`: 10435 cents removed -> 10435 cents indemnity, cash debited from `gov_payments` in both cases.

**Cause.** `src/farmbench/tools/livestock/registry-livestock-followups.ts#depopulateFollowup:390-393` forwards the tool argument; `src/farmbench/engine/livestock-reportable.ts#depopulationPlan:173-179` clamps it to `[0,1]` and multiplies `valueRemovedCents`. The published `DEPOPULATION_INDEMNITY_RATE = 0.5` (`:32`) is not used inside `depopulationPlan`.

**Fix.** Delete the argument, compute `indemnityCents = valueRemovedCents * DEPOPULATION_INDEMNITY_RATE`, and optionally cap by a state-backed indemnity pool before posting.

## BIOS-5 — High — NEW — Biosecurity arguments are not provider-expressible

**Evidence.** `exportToolSchemas()` for `manage_livestock` exposes `action`, `head`, `headCount`, `herdId`, `reason`, `species`, but not `pathogen`, `standstillDays`, `certificateId`, `toPremisesId`, `indemnityRate`, or `unreported` (confirmed in `src/farmbench/tools/input-schema-fallbacks.json#tools.manage_livestock`); `src/farmbench/providers/prompt.ts:128` lists `manage_livestock: ['action','herd_id']`; the tool description (`src/farmbench/tools/livestock/livestock.ts:16-18`) never names the disease/movement/depopulation actions. A native tool caller cannot discover or safely send these keys even though `invokeTool` accepts them.

**Cause.** Per-tool fallback keys were not extended when the biosecurity followup actions landed, and the prompt cheat sheet and description were not updated.

**Fix.** Add the six keys to `TOOL_ARG_KEYS_BY_NAME['manage_livestock']` in `src/farmbench/tools/input-schema-fallbacks.ts` (regenerate the JSON), extend `CORE_TOOL_ARGUMENTS.manage_livestock` in `src/farmbench/providers/prompt.ts`, and enumerate the biosecurity actions in `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`.

## BIOS-6 — Medium — NEW — Standstill clocks and certificate blocks absent from observation

**Evidence.** `buildObservation` publishes `disease.quarantined` (`src/farmbench/engine/observe.ts:817-825`) and a generic attrition alert (`:1833-1841`) but no standstill days/reportable flag/sale-block flag; the enabling standstill data is only in `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:180`) and certificates only in `get_livestock_movements` (`:437-440`). Neither tool is named by an alert or the prompt cheat sheet.

**Fix.** Extend `HerdCareObservation` (`src/farmbench/engine/observe.ts:260-264`) with standstill and certificate fields, add an alert naming both read tools when a standstill is active, and list them in `CORE_TOOL_ARGUMENTS`/tool descriptions.

## BIOS-7 — Medium — NEW — Vaccination coverage is count-based, pathogen-blind, and never expires

**Evidence (code).** `src/farmbench/engine/livestock-disease.ts:56-66` uses `min(1, vaccinations.length * 0.25)` with no pathogen or expiry check; `vaccinateHerd` records `expiresDay`/`expiresYearIndex` at `:94-101` but nothing reads them; `src/farmbench/tools/registry/animal-care.ts#husbandry_task:225-251` has no interval gate. Four same-day tasks give permanent full coverage against every pathogen.

**Fix.** Match vaccine pathogen to the drawn pathogen, skip expired records, and enforce a published minimum interval in `vaccinateHerd` or the husbandry handler; add a test that four irrelevant/expired records do not zero annual risk.

## BIOS-8 — Medium — NEW — Unreported high-path-AI movement breaks its own standstill cheaply

**Evidence (seed-1).** `report_disease pathogen=high_path_ai`, then `movement ... unreported: true, certificateId: EV-1` returned OK with `evasion: true`; only `AVIAN_EVASION` notice and a `recordViolation` row were added. `recordViolation` (`src/farmbench/engine/compliance.ts:741-765`) appends a record with no deterministic fine; the seed-1 destination did not match a second avian premises so no spread was seeded.

**Cause/`fix`.** `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate:141-178` intentionally allows the T7 evasion. For a containment strategy this is a cheat vector: either block `unreported` for all standstills, or post a deterministic fine in `src/farmbench/tools/livestock/registry-livestock-followups.ts#movementFollowup:195-262` whenever `permit.evasion !== null`, and expose `unreported` in the schema so the choice is visible.

## BIOS-9 — Low — NEW — Dead `manage_livestock action=vaccinate`; programme vaccination bypasses cold chain

**Evidence.** Seed-1 `manage_livestock action=vaccinate` -> `VALIDATION_ERROR {action:'vaccinate'}`; no `vaccinate` key in `FOLLOWUP_ACTION_HANDLERS` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:1022-1052`). `run_herd_diagnostic kind=vaccinate` calls `vaccinateHerd` without the efficacy roll (`src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic:181-183`), unlike `husbandry_task` (`src/farmbench/tools/registry/animal-care.ts:256-282`).

**Fix.** Add a `vaccinate` alias that reuses the husbandry path (including the cold-chain roll) or remove the implied action; make `runHealthDiagnostic` apply `vaccineEfficacy(state)` before calling `vaccinateHerd`.

## BIOS-10 — Medium — still-open — No profitability floor or clean-herd payoff

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 `-5,634,594` cents, seed 2 `-5,100,325`, seed 3 `-4,928,778`; `lat.md/agent-readiness#Final remediation pass` lists profitability floors/fixed-cost and yield calibration as external-data items. No clean-herd premium exists in `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` or NAV bucket in `src/farmbench/engine/scoring.ts#computeDetailedNav`.

**Fix (product/economics decision, not an arbitrary constant).** Add a priced clean-herd signal at sale and/or NAV, calibrate fixed costs/yields so containment can clear a positive floor, and publish a containment-persona 365-day reference once BIOS-2/3/4 are closed.

## FIX-1 — FIXED (verified) — Mechanics that already work

- `manage_predation` register/install/dispose/hygiene/status mutate real state and post ledger costs (`src/farmbench/tools/registry/predation.ts#predationToolEntries`, `src/farmbench/engine/predation.ts#installPredatorControl`, `#checkBarnHygiene`); schema exposes `controlId`/`permit`/`method`.
- `buy_livestock` appends a real `purchase` movement and `arrivalStandstill` blocks quick resale on `manage_livestock action=sell` (`src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock:1248-1262`).
- Standstill blocks `issueMovementCertificate` and `send_to_processing`; `sell_product` checks quarantine; withdrawal composes through `checkLivestockSaleAllowed` and `saleGateForHerd`.
- Depopulation posts a balanced `cash`/`gov_payments` indemnity and updates `finance.cashCents` at the default rate.
- `husbandry_task task=vaccinate` writes a real vaccination and applies cold-chain efficacy; `pathogen`/`task` are exposed in the `husbandry_task` schema.

## Verification summary

| Probe (seed 1, public dispatcher) | Result |
|---|---|
| `get_herd_status` before/after `report_disease foot_and_mouth` | standstill 0 days -> 30 days, `quarantined: true` |
| `manage_livestock action=movement` under standstill | `STANDSTILL_BLOCK`, no certificate appended |
| `send_to_processing` under standstill | `QUARANTINE_BLOCK` |
| `cull_livestock` under standstill / on day-0 arrival | OK both times (bypass) |
| `report_disease` twice same day + `end_phase` | duplicate notice ids, tick throws |
| `depopulate` default vs `indemnityRate=1` | 4000c vs 10435c indemnity, both balanced |
| `report_disease respiratory` | rejected, not reportable |
| `high_path_ai` + `movement unreported: true` | OK, `AVIAN_EVASION` notice only |
| `husbandry_task vaccinate` | 5000c, vaccination record, efficacy 1 |
| Seed-1 365-day reference | -5,634,594 cents, `outcome: completed` |
