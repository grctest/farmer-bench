# Verification record: EQIP cost-share (current-source re-verification)

## Method and constraints

- Source-first static audit of the current `src/` tree and the designated design docs. Current findings were formed before consulting the prior report; prior files in this folder were read only as historical leads.
- **No tests or test commands were run** (`bun test`, npm test, harnesses, CI/check chains). **No live model provider / LLM API** was called. **No subagents** were spawned. **No source, test, catalog, config or `lat.md/` file was modified.**
- No fixed-seed dispatcher probe was authorized; runtime behavior was **not re-probed**. Any statement about a successful tool path is therefore **not** claimed as `runtime-probed`.
- Committed artifacts (golden hashes, reference baselines) were not consulted as proof of today's behavior.

## Evidence frame (persona)

- Fixed seed: **7** (recorded only).
- Ruleset: **standard**.
- Opening scenario: **default opening**.
- Horizon: **365 days, 4 phases/day, 1,460 ticks**.
- No seed-1 or generic reference profitability is assumed; source arithmetic proves only the payment formula and the impossibility/gate shape, not run success.

## Evidence labels used

- **source-verified** — every current claim in this report, derived from the files below.
- **historical** — only text attributed to the previous report (`findings-and-fixes.md#Resolved-since-prior-audit` and stage notes marked "Historical").
- **runtime-probed** / **committed-artifact** — none claimed.

## Design docs read (non-test Markdown directly under `lat.md/`, plus root docs)

Focus docs: `lat.md/information-programs.md`, `lat.md/compliance-trade.md` (Certifications), `lat.md/environmental-systems.md`, `lat.md/enterprise-economics.md` (Ancillary income), `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`; root `README.md`, `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/` and `deferred/` were not used to establish current status.

## Source files and symbols inspected

| File | Symbols / ranges | What it established |
|---|---|---|
| `src/farmbench/tools/registry/programs.ts` | `#COST_SHARE_DEFINITIONS:142-171`; EQIP helpers `:195-457`; `#programsToolEntries` / `apply_grant:502-1405` (EQIP branch `:792-1155`); `apply_eqip_preapproval:1406-1511`; `close_program_documents:1839-2011` | Program identity, gates, cost resolution, scheduled receivable, state-bound markers and rejection codes |
| `src/farmbench/engine/programs.ts` | `#programApproved:29-35`; `#normalizeProgramId:54-63`; `#programStackingConflict:78-105`; `#crpConservationConflict:265-284`; `#ExtendedProgramCode:496-508`; `#evaluateExtendedProgram:557-652`; `#extendedProgramPaymentCents:655-670`; `#allocateExtendedPrograms:673-705`; `#postFsaArcPlc:1515-1745` | Stacking table, shared evaluator, payment formula, allocator liveness |
| `src/farmbench/engine/calibrated-finance.ts` | `#eqipReimbursementLagDays:336-341`; `#CALIBRATED_PROGRAMS:346-365`; `#eqipCoverCropRateCentsPerAcre:368-373` | 50%-share inputs, rate band 3,400-4,200c, lag band 60-120 days, 45,000,000c cap |
| `src/farmbench/engine/finance/transfers-night.ts` | `#grantReceiptsNight:260-326`; `#crpRentalNight:349-` | Once-keyed cash settlement and CRP rental separation |
| `src/farmbench/engine/finance-system.ts` | Night chain call at `:174` | Confirms `grantReceiptsNight` is live |
| `src/farmbench/tools/registry/observe.ts` | `get_programs:1301-1413` | Published applications/funds and FSA/CRP readouts; no derived EQIP section |
| `src/farmbench/engine/observe-alerts.ts` | `#scheduledDeadline:545-572` | `grant_payment` due day and `get_programs` enabling tool |
| `src/farmbench/engine/observe-views.ts` | `programHints:1695-1705` | EQIP application hints point at `get_programs` |
| `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry/schema-extras.ts`, `src/farmbench/tools/registry.ts` | `#COMMON_TOOL_ARG_KEYS:1199-1357`; `#fallbackArgKeysFor:1401-1420`; `#AUDITED_TOOL_ARG_KEYS.apply_grant:437-449`; `#schemaWithExtraArgs:17-43`; `TOOL_REGISTRY` construction `:844-905`; `exportToolSchemas:1157-1207` | `fieldId`/`practice` in the provider schema; caller-rate keys excluded; no required-args override for these tools |
| `src/farmbench/engine/compliance.ts` | `#ViolationKind:780-809`; `#INSPECTION_FINE_CENTS:812-838`; `#recordViolation:1064` | Only `crp_planting` is checked by EQIP; other persisted violation kinds exist |
| `src/farmbench/engine/infrastructure-service.ts` | `#fieldInfrastructureServiceFactor:210-233`; `#applyInfrastructureServiceDerates:242-248` | No EQIP caller |
| `src/farmbench/engine/certifications.ts`, `src/farmbench/engine/tax.ts` | `#certificationHabitatWorkRecorded:399-` (used `:508`); `#recordedTaxElectionAssetClass:168-` (used `:184`) | Changed files from the post-remediation note are not on the EQIP payment path |
| `src/farmbench/tools/registry/leases.ts`, `registry-work-order-planting.ts` | `enroll_crp:2121`, key write `:2189`; planting CRP gate `:902` | CRP marker form `crp:<parcelId>` and its downstream use |
| Repository-wide symbol search | `eqipReimbursementLagDays`, `programPracticeCostKey`, `fieldInfrastructureServiceFactor` | Confirms dead/uncalled status claimed in EQ-01, EQ-05, EQ-08 |

## What source verification can and cannot establish

- **Can** establish: the definition's share/rate/lag/pool; that caller amounts are ignored; that rejection codes are declared and returned; that a state-bound claim key and once-keyed settlement exist; that the cost basis is over-broad; that preapproval carries no chronology; that two lag helpers disagree; that the allocator and state-bound cost writer are uncalled; that the conservation gate checks one violation kind.
- **Cannot** establish: that a seeded dispatcher run reaches these paths, that a 50% payment actually posts in a given run, or that any seed is profitable. No such claim is made.

## Limits

- No 365-day run proves repeatability, economics or recoverability at runtime.
- Preapproval chronology and the over-broad cost basis were derived from key formats and handler checks, not from executed tool calls.
- The over-broad CRP conflict is a conservative false-positive path; no acreage-level collision was executed.
- All line numbers refer to the files as read on 2026-12-18; the report was rewritten from source, not from the earlier audit.
