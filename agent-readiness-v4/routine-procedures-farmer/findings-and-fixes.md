# Findings and fixes — routine-procedures farmer (v4)

All v3 findings were re-verified against current source. **Three fixes landed (F1, F3, F4); six findings remain still-open (F2, F5, F6, F7, F8, F9).** V1/V2 money fixes remain FIXED; V3 profitability remains still-open. No finding is NEW or REGRESSED. F1 was confirmed by a fixed-seed probe; other items are source-verified, runtime not re-probed.

## Findings at a glance

| ID | Severity | Status | Evidence |
|---|---|---|---|
| F1 | Critical | FIXED (probe-confirmed) | `src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate:843-852`; `registry-livestock-sales.ts:1200-1213` |
| F2 | High | still-open | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1326` |
| F3 | High | FIXED | `src/farmbench/engine/routine-husbandry.ts:164-204` |
| F4 | High | FIXED | `src/farmbench/engine/routine-husbandry.ts:144-148` |
| F5 | Medium | still-open | `src/farmbench/tools/registry/foundation.ts:185-274`; `observe-views.ts:1757-1784` |
| F6 | Medium | still-open | `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES`; `registry-livestock-husbandry.ts:1326` |
| F7 | Medium | still-open | `src/farmbench/engine/livestock-welfare.ts`; `livestock-husbandry.ts#herdDiscipline` |
| F8 | Low | still-open | `src/farmbench/tools/input-schema-fallbacks.json`; `registry.ts:208-248` |
| F9 | Low | still-open | `src/farmbench/engine/livestock-husbandry.ts:688` (symbol location) |

## F1 — Critical — FIXED (probe-confirmed) — Adult cattle purchase crash

**Prior v3 finding.** `buy_livestock {adult:true}` wrote a negative `bornYearIndex`, and the first Night tick threw `TypeError: genetics record … is invalid`.

**Current evidence.** `src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate:843-852` now clamps `bornYearIndex = Math.max(0, Math.floor(ordinal/365))` and `bornDay` into 1..365 via `normalizeGeneticsBirthDate` (`:854-872`); `src/farmbench/tools/livestock/registry-livestock-sales.ts:1200-1213` uses it, and `ageDays` for `adult:true` is set to at least 450 (`:1090-1095`). Probe: `buy_livestock` returned `OK` (`H-002`), `end_phase` returned `OK`, and `schedule_sync_protocol` on H-002 returned `OK`.

**Fix.** None needed; this was the V3-remediation birth-year fix. Preserve it when adjusting livestock purchase.

## F2 — High — still-open — Skill gate caller-trusted and default free pass

**Evidence.** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1326`: `const skill = numberArg(input, 'skill', worker?.skill ?? 1)`. The caller can assert skill; no operator defaults to 1, above every floor. `routine-husbandry.ts:141-143` only compares the number.

**Fix.** Use only `worker.skill` when `operatorId` is given; otherwise use a named owner-skill constant from state. Remove `skill` from accepted arg keys (see F8). Require `stockperson` specialty or a safety certificate for dehorn/castrate (F6). Add tests for override, low-skill operator, and no-operator dental.

## F3 — High — FIXED — Complications now carry treatment, withdrawal, and cost

**Current evidence.** `src/farmbench/engine/routine-husbandry.ts:164-204`: `complicationCostCents = round(costCents*0.5)` (`:164-166`), `withdrawalTicks = COMPLICATION_WITHDRAWAL_DAYS*4` (`:167`), `recordTreatment(...)` (`:168-177`), record fields `complication`/`followUpDueDay`/`withdrawalTicks`/`complicationCostCents` (`:178-191`), and a second `postLedgerEntry` (`:201-204`).

**Fix.** None needed. Residual (not the original finding): complication probability is still a per-procedure constant, and no observation alert fires for `followUpDueDay`.

## F4 — High — FIXED — 20-record cap is now a ring

**Current evidence.** `src/farmbench/engine/routine-husbandry.ts:144-148` computes `kept = records.length >= MAX_PROCEDURES_PER_HERD ? records.slice(records.length - MAX + 1) : records` before drawing/appending, so records are bounded without rejecting new procedures. The invariant cap remains enforced upstream.

**Fix.** None needed.

## F5 — Medium — still-open — No procedure read tool or observation

**Evidence.** `src/farmbench/tools/registry/foundation.ts#herdStatus:185-274` has no `procedures` key; `src/farmbench/engine/observe-views.ts#buildObservation` `allAlerts` (`:1757-1784`) has no procedure alert; no `get_routine_procedure_status` tool in the registry.

**Fix.** Add `routineProcedureAlerts` to `routine-husbandry.ts`, call from `buildObservation`, add a `get_routine_procedure_status` tool, and add a short `procedures` projection to `herdStatus`.

## F6 — Medium — still-open — Specialty/certification do not gate procedures

**Evidence.** `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES`, `#setWorkerSpecialty`, `#attemptCertification` exist, but `registry-livestock-husbandry.ts:1326` reads only `worker.skill`/`operatorId`.

**Fix.** Gate dehorn/castrate on `specialty === 'stockperson'` or a named safety certificate; derive skill via `workerSkillFactor`; return enabling-tool-coded rejections.

## F7 — Medium — still-open — Downstream signal inert

**Evidence.** No procedure channel in `src/farmbench/engine/livestock-welfare.ts`; `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` ignores `herd.procedures`; sale gates read treatments/welfare health/density/care only. v3's with-vs-without probe (NAV difference = fees) stands structurally; not re-run in v4.

**Fix.** Add `husbandryProcedureScore` to `routine-husbandry.ts`, fold into `herdWelfare` and the sale multiplier, add a Night discipline credit, and publish a with-vs-without NAV regression.

## F8 — Low — still-open — Schema omits `skill`

**Evidence.** `src/farmbench/tools/input-schema-fallbacks.json` per-tool keys for `manage_livestock` include `operator_id` but not `skill`; `ALL_TOOL_ARG_KEYS` includes `skill`; dispatch validation uses a broad schema without `additionalProperties:false` (`src/farmbench/tools/registry.ts:208-248`).

**Fix.** Once F2 removes caller-trusted skill, drop `skill` from the arg-key sets; otherwise add it to per-tool fallback keys.

## F9 — Low — still-open — Prompt citation drift

**Evidence.** Prompt §4 names `src/farmbench/engine/livestock-health.ts#assessTreatmentPrecision`; the symbol is exported from `src/farmbench/engine/livestock-husbandry.ts:688` and imported by `registry-livestock-husbandry.ts`.

**Fix.** Correct the prompt/doc reference; no runtime change.

## v3 findings now closed by applied fixes

- **F1 FIXED (probe-confirmed)** — V3-remediation `purchaseBirthDate` clamp; adult purchase plus phase advance no longer crashes.
- **F3 FIXED** — complications now post `recordTreatment`, withdrawal, cost, follow-up, and a second ledger line.
- **F4 FIXED** — 20-record cap converted to a bounded ring buffer.
- **V1/V2 remain FIXED** — ledger-derived cash for procedures and vet/pregnancy/birth-assist fees still verified in current source.

No other v3 finding was closed. The V3 findings remediation pass also covered fraction-kg lots, plan amendments, auction fees, `bin_entry`, notice ids, winterisation, spray residues, and per-zone VRI/ET/frost/protected-crop/FSA-tax-lender/crew/value-added wiring — none touch skill gating, procedure observation, specialty gating, downstream welfare, schema exposure, or the prompt citation.

## Verification limits

A fixed-seed probe confirmed F1 (adult purchase + `end_phase` + sync-protocol booking). All other findings, including F3/F4, are **source-verified, runtime not re-probed**; the 365-day with-vs-without NAV comparison was not re-run. No live model provider was used.
