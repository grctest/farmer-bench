# Findings and fixes — certified-organic + ecosystem-services farmer (v2)

Severity reflects impact on an AI agent completing a reachable, auditable, profitable 365-day compliance/credit season through the **public tool surface**. "Verified" means reproduced on the current tree with seed `1` through `createRun` → `createSession` → `invokeTool` (no live model provider), backed by source inspection. Line numbers are from the current audited tree.

## Disposition summary

Every v1 finding (CE-1…CE-12) was re-derived against current code. **None of the core semantic findings were fixed by the seven post-v1 passes**, which focused on run stability, economics, and other personas (`agent-readiness/implementation-status.md`, `CHANGELOG.md`). The parent knowledge graph concurs (`lat.md/agent-readiness.md#Certified and ecosystem-services farmer`). One v1 follow-up is closed and one finding is partially improved.

| ID | Severity | v1 status | Current status | Evidence |
|---|---|---|---|---|
| CE-1 | Critical | open | **still-open** | organic `transition_years: 3`; probe `daysRemaining: 1095` |
| CE-2 | Critical | open | **still-open** | `postFsaArcPlc` standing-crop check; probe `FSA_SPOT_CHECK_FAILED` |
| CE-3 | High | open | **still-open** | both elections `OK`; stack ids inert; `fsaEligibility` no callers |
| CE-4 | High | open | **still-open** | clawback no callers/no tool; 5-yr issuance; `practiceVerified` default true |
| CE-5 | High | open | **still-open** | cost-share bypasses `evaluateExtendedProgram`; disaster defs permissive |
| CE-6 | High | open | **still-open** | `executeCommand` unwired; probe `OPSLOG_ACTIONS=[]` |
| CE-7 | High | open | **still-open** | 6 codes → `error` in `toolStatusForCode` |
| CE-8 | Medium | open | **still-open** | probe `recordsComplete: true` at 0 records; probabilistic premium |
| CE-9 | Medium | open | **PARTIAL** | named cert/compliance deadlines added; transition/FSA/CRP/eco still absent |
| CE-10 | Medium | open | **still-open** | day 30 vs day 306 |
| CE-11 | Medium | open | **still-open** | no `readOnly` flag on two reads |
| CE-12 | Low | open | **still-open** | audits only at sale; `expireEcosystemRecords` no callers |
| CE-13 | Medium | — | **NEW, still-open** | EQIP cost-share halves advertised rate |
| CE-14 | Medium | — | **NEW, still-open** | zero-rate disaster programs; no profit-lever warning |
| CE-V | n/a | follow-up | **FIXED** | merged fallback schemas include all needed arg keys |

Verified **non-finding** (unchanged): no duplicate/shadowing tool registrations — 371 registrations / 371 unique names; the four ecosystem tools each appear once.

---

## Critical

### CE-1 — The persona's organic premium cannot pay in one season (still-open)
**Where:** `src/farmbench/catalog/data/certifications/certifications.json` (`organic`: `transition_years: 3`, `premium_pct: 18`); `src/farmbench/engine/certifications.ts#createCertificationApplication:212-228`, `#certificationStatus:63-69`, `#activeCertifications:97-120`, `#certificationPremiumPct:126-142`; `src/farmbench/tools/registry/certification.ts:93-153`.
**Evidence (verified):** `apply_certification {certification:'organic', acres:40}` debits 120,000c and returns `daysRemaining: 1095`; `get_certifications` reports `status: 'applying'`, `active` excludes organic. 1,095 days > 365-day horizon, so the 18% premium is never paid. Only `local_csa` (0 years, 12%) is reachable; `welfare_certified`/`grass_fed` (1 yr) and `pollinator_friendly` (2 yr) are equally unreachable.
**Fix:** add a reachable one-season `organic_transitional` profile (`transition_years: 0`, reduced premium, stricter record requirement), or persist `startedAt` across `--years > 1` runs and expose carry-over. In `get_certifications`, set `data.unreachableThisRun` when `daysRemaining > 365 - state.clock.day`.

### CE-2 — FSA payment is voided by a normal harvest (still-open)
**Where:** `src/farmbench/engine/programs.ts#postFsaArcPlc:839-963` (standing-crop computation `:863-869`, spot check `:870-891`), `#acreageSpotCheck:966-1014` (plantedAcres ≤ 0 → fail at `:979-988`).
**Evidence (verified):** after electing PLC with `filedAcres: 20` and planting/harvesting corn, the day-215 season probe emitted `FSA_SPOT_CHECK_FAILED` and posted no payment; `acreageSpotCheck` explicitly fails when no crop is standing.
**Fix:** replace the standing-crop-only check with planted-history evidence (`state.programs.baseAcres`, field history via `field-history.ts#yearsSinceHistoryCrop`, or a stored harvested record keyed to the year); treat `acreageReportKey` filings as authoritative. Keep `acreageSpotCheck` for genuine over-reporting only.

---

## High

### CE-3 — Stacking conflicts and FSA eligibility are not enforced (still-open)
**Where:** `src/farmbench/engine/programs.ts#programStackingConflict:41-58` (ids `eqip:crp`, `arc:plc`), `#fsaEligibility:114-146`, `#FSA_ENROLMENT_DEADLINE_DAY:66`; `src/farmbench/tools/registry/programs.ts:404-406` (ARC/PLC branch); `src/farmbench/engine/programs.ts#postFsaArcPlc:848-861`.
**Evidence (verified):** two `apply_grant arc_plc` elections (PLC and ARC for corn) both returned `OK`, leaving `['arc_plc:PLC:corn','arc_plc:ARC:corn']`. The conflict set compares `arc:plc`, which never matches real keys. Grep finds `fsaEligibility` only in public barrels.
**Fix:** normalize program ids before conflict comparison; call `programStackingAllowed` in `apply_grant` before appending any application; call `fsaEligibility` with `{enrolledDay, acreageReportDay, baseAcres, adjustedGrossIncomeCents, conservationCompliant}` and return `PROGRAM_CONFLICT` / `CONSERVATION_NONCOMPLIANCE` with the failing reason.

### CE-4 — Ecosystem permanence and verification are advisory (still-open)
**Where:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback:217-256`, `#expireEcosystemRecords:171-191`, `#verifyEcosystemCredits:128-153` (`years = Math.max(1, contract_years)` at `:138`), `#ecosystemCreditUnits:69-89`; `src/farmbench/tools/registry/advanced-systems.ts:1318` (`practiceVerified` default).
**Evidence (verified):** clawback computes 252,000c for a 1-year exit but has no live caller and no cancel tool. Verifying 40 acres issued 70 credits (5 years × 0.35/acre) and settled 126,000c on day 1 with `practiceVerified` omitted. Bulk `expireEcosystemRecords` is uncalled; only the singular `ecosystemRecordExpired` runs.
**Fix:** add `cancel_ecosystem_enrollment` calling `ecosystemPermanenceClawback` with a real `fines`/`cash` posting and a `cancelled` marker; require `evidence: {fieldId, loggedActions, practice}` for verification; issue one year per verification with a same-year guard; delete or wire `expireEcosystemRecords`.

### CE-5 — Two advertised program rejection codes cannot fire from cost-share (still-open)
**Where:** `src/farmbench/tools/registry/programs.ts:21-74` (all disaster defs `requiresApprovalBeforePractice: false`, `conflictsWith: []`), `:255-355` (cost-share branch bypasses `evaluateExtendedProgram`); `src/farmbench/engine/programs.ts#evaluateExtendedProgram:313-390` (reject sites `:357, :364`); `src/farmbench/tools/tool-codes.ts:27-28`.
**Evidence (verified):** `PRACTICE_BEFORE_APPROVAL` and `PROGRAM_CONFLICT` are registered canonical codes and reachable only through `evaluateExtendedProgram`, but no shipped tool path drives cost-share through it, and no shipped definition requires preapproval or declares a real conflict.
**Fix:** define at least one preapproval-required cost-share program; route EQIP/CSP through `evaluateExtendedProgram` with a catalog `ExtendedProgramDefinition`; populate `conflictsWith` with ids that actually occur in `programsState.applications`.

### CE-6 — The dispatcher never writes operations-log entries (still-open)
**Where:** `src/farmbench/engine/commands.ts:1` (`@intentional-unwired`), `#executeCommand:56-97`; `src/farmbench/engine/operations-log.ts#appendOperationsLogEntry:54-64`; `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder`.
**Evidence (verified):** `executeCommand` appears only in public barrels; the season probe's final `operationsLog` was empty despite completed plant/harvest work orders. Only manual `file_log_entry` produced entries.
**Fix:** append a `filedByAgent: false` entry from `completeWorkOrder` (or `invokeToolCore`) whenever a recordable order completes; keep `filedByAgent: true` only for `file_log_entry`; add an invariant/test that every completed recordable order has a matching entry unless waived.

### CE-7 — Recoverable rejections look like harness errors (still-open)
**Where:** `src/farmbench/tools/registry-types.ts#toolStatusForCode:260-274`; `src/farmbench/tools/tool-codes.ts:23-34, 65-83, 124-199`.
**Evidence (verified):** `MISSING_DOCUMENT`, `DISASTER_PREREQUISITE_MISSING`, `CONSERVATION_NONCOMPLIANCE`, `DEADLINE_PASSED`, `FUNDS_EXHAUSTED`, and `INVALID_APPLICATION` are handler codes not in `BOUNDARY_RESULT_CODES` or `CANONICAL_TOOL_ERROR_CODES`, so they map to `error`. Only `PRACTICE_BEFORE_APPROVAL` and `PROGRAM_CONFLICT` are canonical → `rejected`.
**Fix:** add the six domain codes to a `RECOVERABLE_RESULT_CODES` set consulted by `toolStatusForCode`; include `missingDocuments`, `enablingTool`, and `deadlineDay` in each rejection's `data`.

---

## Medium

### CE-8 — Records are cosmetic until an audit draw (still-open)
**Where:** `src/farmbench/engine/certifications.ts#certificationExpectedRecords:145-160`, `#certificationRecordsComplete:163-172`, `#resolveCertificationSale:328-360`; `src/farmbench/tools/registry/certification.ts:254-263`.
**Evidence (verified):** probe reported applying organic `recordsComplete: true`, `expectedRecords: 0`, `recordCount: 0`; on a certified claim with 0 records the premium pays unless the seeded audit fires (source comment "That is the temptation" at line 341).
**Fix:** return `recordsComplete: false` / `applicable: false` for non-certified applications; make the premium deterministic on records or surface `auditFired`/`fraudCaught`/`suspendedApplicationIds`/`recordsExpected` in the sale result.

### CE-9 — Compliance deadlines are only partially visible (PARTIAL)
**Where:** `src/farmbench/engine/observe.ts#namedDeadlines:1270-1404` (cert expiry/reinstatement `:1342-1364`, compliance filings `:1383-1403`), `NAMED_DEADLINE_HORIZON_DAYS:35`, `NEAR_TERM_DEADLINE_DAYS:32`; `src/farmbench/tools/registry/finance.ts#get_upcoming_obligations`.
**Evidence (verified):** Wave A added `namedDeadlines` on a 60-day horizon including certification expiry, compliance filings, insurance, contracts, and leases — genuine improvement over v1. Still absent: `certifiedAt` transition completion, FSA election/acreage/payment days, CRP day 200, disaster deadlines, ecosystem contract end. Seed-1 day-1 `deadlines` array was empty. `get_upcoming_obligations` remains payables-only (30-day horizon, probe).
**Fix:** extend `namedDeadlines` with the missing terms, driven by the documented constants (import from `programs.ts`, `certifications.ts`, `ecosystem-markets.ts`), each with an `enablingTool`.

### CE-10 — FSA deadline mismatch between docs and code (still-open)
**Where:** `src/farmbench/engine/programs.ts#FSA_ENROLMENT_DEADLINE_DAY:66`; `src/farmbench/tools/registry/programs.ts#ARC_PLC_DEADLINE_DAY:110` used at `:377-383`.
**Evidence:** engine constant 30, tool enforces 306; `lat.md/information-programs.md#Programs` cites the engine constant.
**Fix:** have `apply_grant` import/use `FSA_ENROLMENT_DEADLINE_DAY` (and the acreage-report day) rather than a local duplicate; delete the duplicate constant or reconcile the docs.

### CE-11 — Read tools not marked read-only (still-open)
**Where:** `src/farmbench/tools/registry/certification.ts:204-211`; `src/farmbench/tools/registry/advanced-systems.ts:202+`.
**Evidence:** grep for `readOnly` in both files returns nothing; `get_records_status` (`records.ts:55`) has the flag.
**Fix:** add `readOnly: true` to `get_certifications` and `get_ecosystem_markets`.

### CE-12 — Audits only at sale; bulk expiry helper dead (still-open)
**Where:** `src/farmbench/engine/certifications.ts#certificationAuditFires:174-194` (only caller `resolveCertificationSale:334`); `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecords:171-191` (no callers; singular `ecosystemRecordExpired` used in `financial-lifecycle.ts`).
**Fix:** add a nightly certification audit hook to the finance/compliance Night pipeline; either wire `expireEcosystemRecords` into the Night lifecycle or remove it and document per-record expiry.

### CE-13 — EQIP cost-share silently pays half the advertised per-acre rate (NEW)
**Where:** `src/farmbench/tools/registry/programs.ts:88-100` (EQIP `rateCentsPerAcre: 4500`, `costSharePct: 50`), `:280-291` (`eligibleCostCents` default and `requested` formula).
**Evidence (verified):** `eligibleCostCents` defaults to `acres * 4500`, so the 50% cost-share term caps `requested` at `acres * 2250`. Probe: 40 acres → 90,000c, not 180,000c. Neither the tool description nor the result explains the halving.
**Fix:** disclose the cost-share math in the description/result, or pay the full per-acre rate when `eligibleCostCents` is not supplied; add a regression test pinning the intended payment.

### CE-14 — Zero-rate provisional programs and no profit-lever warning (NEW)
**Where:** `src/farmbench/tools/registry/programs.ts:22-34, 61-74` (`livestock_indemnity`, `bee_disaster` `rateCentsPerAcre: 0`), `:182-203` (`paymentPendingRates: true`, no posting); `src/farmbench/engine/profit-opportunities.ts:77-80` (program lever text); `src/farmbench/engine/disaster-aid.ts:24-25` (feed/grazing rates are non-zero).
**Evidence:** approved zero-rate applications book no cash; the current `get_profit_levers` text no longer carries the v1-era "rates uncalibrated / pay nothing" disclosure documented in `implementation-status.md` F5.
**Fix:** restore an explicit "rates provisional, may pay $0" note to `get_profit_levers` and the `apply_grant` description; or remove the zero-rate provisional definitions until calibrated.

### CE-V — v1 schema follow-up (FIXED)
**Where:** `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (Wave A merged `COMMON_TOOL_ARG_KEYS`); `src/farmbench/tools/registry.ts#fallbackInputSchema`.
**Evidence (verified):** `programId`, `recordId`, `practiceVerified`, `filedDocuments`, `answers`, `horizonDays` are present in the merged fallback keys; the probe successfully drove verify/settle with `recordId`. The v1 "provider-facing schemas not exhaustively validated" follow-up is closed.

---

## Low

### CE-12 (continued) — see Medium section; audits and bulk expiry remain unchanged.

---

## Verification notes

- Tool registration and duplicate check used the assembled `TOOL_REGISTRY` at runtime: 371/371 unique.
- Probes called `invokeTool` directly (matching sibling persona audits). The premium-on-sale probe injected a synthetic saleable lot to isolate the live `resolveCertificationSale` path because the seed-1 crop stand produced a 0-quantity harvest lot (crop agronomy, out of scope); the sale itself returned a real 12% premium and cash.
- No source files were modified by this audit; fixes above are recommendations. No files outside `agent-readiness-v2/certified-organic-ecosystem-farmer/` were changed.
