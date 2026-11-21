# Findings and fixes — certified-organic + ecosystem-services farmer (v3)

Severity reflects impact on an AI agent completing a reachable, auditable, profitable 365-day compliance/credit season through the **public tool surface**. "Verified" means reproduced on the current tree with seed `1` through `createRun` -> `createSession` -> `invokeTool` (no live model provider), backed by source inspection. Line numbers are from the current audited tree; v1/v2 line numbers were not trusted.

## Disposition summary

Every v1 finding (CE-1…CE-12) and every v2 finding (CE-13, CE-14, CE-V) was re-derived against current source. Since v2, a broad remediation pass fixed most of the core semantic blockers. Three NEW findings remain.

| ID | Severity | v1 | v2 | Current (v3) | Evidence |
|---|---|---|---|---|---|
| CE-1 | Critical | open | still-open | **FIXED** | `organic_transitional` in catalog (0 yr, 9%); probe `daysRemaining: 0`, sale premium 9% |
| CE-2 | Critical | open | still-open | **FIXED** | `fsaPlantedAcresForCrop`; probe spot check passed, no `FSA_SPOT_CHECK_FAILED` |
| CE-3 | High | open | still-open | **FIXED** | `fsaEligibility` + `programStackingAllowed` called; probe second ARC -> `PROGRAM_CONFLICT` |
| CE-4 | High | open | still-open | **PARTIAL** | clawback + expiry wired; probe clawback 126,000c; 5-yr issuance + optional evidence remain |
| CE-5 | High | open | still-open | **FIXED** | EQIP/CSP through `evaluateExtendedProgram`; probe `PRACTICE_BEFORE_APPROVAL` |
| CE-6 | High | open | still-open | **still-open** | `executeCommand` still `@intentional-unwired`; no auto log entries |
| CE-7 | High | open | still-open | **FIXED** | `DOMAIN_REJECTION_CODES`; probe `MISSING_DOCUMENT` -> `rejected` |
| CE-8 | Medium | open | still-open | **PARTIAL** | honest `recordsComplete`; premium still probabilistic |
| CE-9 | Medium | open | PARTIAL | **PARTIAL** | more named deadlines + `fsa_election`; no payment/CRP/eco/transition terms |
| CE-10 | Medium | open | still-open | **FIXED** | `apply_grant` uses day 30; probe `deadlineDay: 30` |
| CE-11 | Medium | open | still-open | **FIXED** | both read tools `readOnly: true` (source + probe) |
| CE-12 | Low | open | still-open | **PARTIAL** | eco expiry wired; `auditCertificationsNight` still has no caller |
| CE-13 | Medium | — | NEW | **FIXED** | cost-share math disclosed in result data |
| CE-14 | Medium | — | NEW | **FIXED** | provisional-rate warning in levers/description; `RATES_PENDING` |
| CE-V | n/a | follow-up | FIXED | **FIXED** | merged fallback schemas still include all needed arg keys |

Verified non-finding (unchanged): no duplicate/shadowing tool registrations — 401 registrations / 401 unique names; the five ecosystem tools each appear once.

---

## Severity-ranked findings and exact fixes

### NEW-17 — Seed-1 compliance/credit year is still unprofitable (High, NEW, still-open)

**Where:** cross-cutting; `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/catalog/economics.ts`, `src/farmbench/engine/calibrated-finance.ts`; tracked in `lat.md/agent-readiness.md#Final remediation pass` and `lat.md/validity-evidence.md#Baselines`.
**Evidence (verified):** full 365-day seed-1 dispatcher run (FSA election, no farming) opened at 26,586,000c NAV and closed at 22,090,360c (-4,495,640c). No profitability floor is enforced by `scripts/check-reference-year.ts`.
**Fix:** external economic calibration of fixed costs and realized yields plus a product decision on a profitability floor; then enforce the floor in `scripts/check-reference-year.ts`. Add a seed-1 agent-readiness regression that asserts each compliance lever posts cash and reports the NAV delta.

### CE-4 — Ecosystem credits remain a 5-year windfall with optional evidence (High, PARTIAL)

**Where:** `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCredits:151` (`years = Math.max(1, program.contract_years)` at `:165`); `#ecosystemCreditUnits:78`; `#verifyEcosystemCreditsForYear:186` (no callers); `#ecosystemEvidenceValid:137`; `src/farmbench/tools/registry/advanced-systems.ts#verifyEcosystemTool:1336` (`practiceVerified` default at `:1369`, optional evidence at `:1370-1386`).
**Evidence (verified):** verifying 20 acres of `eco-carbon-cover` with no evidence issued 35 credits (5 × 0.35 × 20) and settled 63,000c on day 2. The stricter one-year, evidence-mandatory helper is dead. **Fixed half:** `cancel_ecosystem_enrollment` (`src/farmbench/tools/registry/programs.ts:662`) now claws back 126,000c with status `cancelled`; `expireEcosystemRecordsForState` (`ecosystem-markets.ts:273`) is called by `src/farmbench/engine/compliance.ts#sweepComplianceFilings:229`.
**Fix:** call `verifyEcosystemCreditsForYear` (`:186`) from the verify tool; make one-year issuance canonical; require evidence for permanence programs. See stage 5.

### CE-6 — Dispatcher emits no automatic operations-log entries (High, still-open)

**Where:** `src/farmbench/engine/commands.ts:1` (`@intentional-unwired`), `#executeCommand:56` (append at `:72-80`); `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder`; `src/farmbench/engine/operations-log.ts#RECORDABLE_OPERATIONS:17`, `#appendOperationsLogEntry:54`.
**Evidence (verified):** probes left `operationsLog` empty until `file_log_entry` was called manually; `executeCommand` is referenced only by public barrels.
**Fix:** append a `filedByAgent: false` entry on completion of any recordable work order, or call `executeCommand` from `invokeToolCore`; keep `filedByAgent: true` for `file_log_entry` only. See stage 3.

### NEW-15 — FSA spot check accepts base acres as planted evidence (Medium, NEW, still-open)

**Where:** `src/farmbench/engine/programs.ts#fsaPlantedAcresForCrop:714` (`:738-740` base-acres fallback), `#postFsaArcPlc:945` (`:969-975`), `#acreageSpotCheck:1067`.
**Evidence (verified):** at day 215, `fsaPlantedAcresForCrop` returned `{acres: 20, source: 'base_acres'}` with no standing crop or field history, and the spot check passed. PLC payment was 0 only because spot 400c > reference 370c — the gate itself accepted unplanted acres.
**Fix:** require `source: 'standing' | 'field_history'` for the spot check; use base acres only for payment sizing; add `NO_PLANTED_EVIDENCE` to `AcreageSpotCheckCode` (`:588`) and emit a notice.

### CE-8 — Premium still probabilistic and incomplete-records signal dropped (Medium, PARTIAL)

**Where:** `src/farmbench/engine/certifications.ts#resolveCertificationSale:425` (`:461-488`), `#certificationRecordsComplete:202`; `src/farmbench/tools/registry/markets.ts:663-668`.
**Evidence (verified):** `get_certifications` honestly reports `recordsComplete: false` while applying and `true` at 2/2 records (fixed from v2); a sale with incomplete records still pays unless the audit fires, and only `certificationFraudCaught`/`certificationPremiumPct` cross the dispatcher boundary.
**Fix:** gate `premiumPct` on `certificationRecordsComplete` deterministically; forward `recordsIncompleteApplicationIds` and `suspendedApplicationIds` in the sale result. See stages 2 and 4.

### CE-9 — Compliance deadline projection still incomplete (Medium, PARTIAL)

**Where:** `src/farmbench/engine/observe.ts#namedDeadlines:1608` (cert terms `:1682`, filings `:1749`); `src/farmbench/tools/registry/finance.ts#get_upcoming_obligations`; `lat.md/tools.md#Observations`.
**Evidence (verified):** `get_upcoming_obligations` now publishes `deadlines: [{id:'fsa_election', dueDay:30, enablingTool:'apply_grant'}]` (improvement), but `namedDeadlines` still lacks FSA payment/acreage, CRP day 200, ecosystem contract end and transition completion.
**Fix:** project these terms from the published engine constants with `enablingTool` fields. See stages 1 and 6.

### NEW-16 — Ecosystem clawback liability invisible in status read (Low, NEW, still-open)

**Where:** `src/farmbench/tools/registry/advanced-systems.ts#get_ecosystem_markets:175` (data at `:186-205`); `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback:325`.
**Evidence (verified):** the read exposes `navCents` only; after settlement, cancelling debited 126,000c from cash with no prior indication.
**Fix:** add `pendingClawbackCents` per record derived from `ecosystemPermanenceClawback` with current `yearsHeld`.

### CE-12 — Nightly certification audit hook still unwired (Low, PARTIAL)

**Where:** `src/farmbench/engine/certifications.ts#auditCertificationsNight:255`, `#certificationNightAuditKey:237`; no caller (only definition). Ecosystem bulk expiry half is fixed via `src/farmbench/engine/compliance.ts:229`.
**Fix:** call `auditCertificationsNight` in `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` (near `:83`), passing catalog definitions and `recordViolation`.

---

## Findings from v1/v2 that are now FIXED (verified this pass, with current symbols)

- **CE-1 (Critical):** `src/farmbench/catalog/data/certifications/certifications.json` adds `organic_transitional` (0 yr, 9%); `src/farmbench/engine/certifications.ts#certificationsWithTransitional:106`, `#certificationUnreachableThisRun:118`; `src/farmbench/tools/registry/certification.ts#apply_certification:41`, `#get_certifications:210`. Probe: `daysRemaining: 0`, sale premium 9% (460c -> 545c). Classic 3-year organic remains intentionally multi-year.
- **CE-2 (Critical):** `src/farmbench/engine/programs.ts#fsaPlantedAcresForCrop:714` and `#postFsaArcPlc:945`. Probe: day-215 spot check passed on `base_acres` evidence, no `FSA_SPOT_CHECK_FAILED`; no payment only because spot > reference (NEW-15 is the stricter concern).
- **CE-3 (High):** `src/farmbench/engine/programs.ts#normalizeProgramId:46`, `#programStackingConflict:70`, `#programStackingAllowed:91`, `#fsaEligibility:154`; called in `src/farmbench/tools/registry/programs.ts:213,345,382,561,587`. Probe: second ARC election -> `PROGRAM_CONFLICT` (status `rejected`).
- **CE-5 (High):** `src/farmbench/tools/registry/programs.ts#COST_SHARE_DEFINITIONS:88` (EQIP `requiresApprovalBeforePractice: true`, `conflictsWith: ['crp']`) routed through `src/farmbench/engine/programs.ts#evaluateExtendedProgram:353`. Probe: `PRACTICE_BEFORE_APPROVAL` fires.
- **CE-7 (High):** `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES:416` and `src/farmbench/tools/registry-types.ts#toolStatusForCode:285`. Probe: `MISSING_DOCUMENT` -> `rejected`.
- **CE-10 (Medium):** `src/farmbench/tools/registry/programs.ts:12,518` imports/uses `FSA_ENROLMENT_DEADLINE_DAY` (30); local duplicate removed.
- **CE-11 (Medium):** `src/farmbench/tools/registry/certification.ts:214` and `src/farmbench/tools/registry/advanced-systems.ts:179` both set `readOnly: true`.
- **CE-13 (Medium):** `src/farmbench/tools/registry/programs.ts:479-495` returns `advertisedPaymentCents`, `paymentBasis`, `costSharePct`; description at `:199`. The 50% cost-share remains by design but is disclosed.
- **CE-14 (Medium):** `src/farmbench/engine/profit-opportunities.ts:101-106,236`; `src/farmbench/tools/registry/programs.ts:199,268-289` (`RATES_PENDING`, `paymentPendingRates`).
- **CE-V (n/a):** `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` still merges the needed arg keys.

## Verification notes

- Multi-day advancement used the dispatcher's `advance_one_day` special case (`src/farmbench/runner/dispatcher.ts:1213-1260`), which advances a full day through the normal phase cascade and rebinds `session.run`. Reading the original `run` reference gives stale clock/NAV; all season results were read from `session.run`.
- The certified-sale premium probe injected one 100 bu corn lot into the opening inventory to isolate `resolveCertificationSale`; no source files were modified. All other probes used unmodified seed-1 opening state.
- The sale-probe lot omitted `storageStructureId` to satisfy `assertStorageAssignments` (`src/farmbench/engine/state/invariants.ts:406`).
- No source, `lat.md/`, `CHANGELOG.md`, or other folder was modified by this audit. Fixes above are recommendations only.
