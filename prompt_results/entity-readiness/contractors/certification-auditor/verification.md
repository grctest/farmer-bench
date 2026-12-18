# Verification - method, scope and claim limits

Re-audit of the `certification_auditor` program relationship. This document
records how the findings were derived and what they do **not** prove.

## Audit context

| Item | Value |
|---|---|
| Seed | `farmbench-audit-certification-auditor-02` |
| Ruleset | `realism_v1` |
| Opening | `standard` canonical opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks |
| Runtime probe | None. No fixed-seed run was executed. |

The seed is recorded as the context for a future probe. No run was made with
it, so no claim here rests on seed-specific outcomes.

## Method

1. Read the audit contract (`prompts/plan-prompt/contractors-19-certification-auditor.md`).
2. Read the design docs first: `README.md`, `CHANGELOG.md` and the non-test
   Markdown under `lat.md/` relevant to certification, with the current
   implementation map (`tool-catalog.md`, `tool-plumbing.md`, `tools.md`) treated
   as authoritative for structure.
3. Traced the live source from `TOOL_REGISTRY` through
   `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`,
   `validateToolArgs`/`normalizeToolArgKeys` and `invokeTool` to each handler,
   engine mutation, Night caller, observation, ledger/NAV and invariant.
4. Re-derived every finding in current source. Prior reports and the
   `core_plans/_work/digests/C13-contractors.md` digest were used only to
   preserve finding IDs and suggest probes; none establishes current status.
5. Wrote no source change. Only files under
   `prompt_results/entity-readiness/contractors/certification-auditor/` were
   created or replaced.

## Evidence classes

| Class | Meaning in this audit | Used |
|---|---|---|
| source-verified | Read in the current source tree; current status. | Yes, for every finding |
| committed-artifact | Checked-in tests, catalog JSON, generated tool reference, changelog. Dated evidence, not proof of current behavior. | Yes (`tests/unit/entity-readiness/contractors-certification-auditor.test.ts`, `src/farmbench/catalog/data/certifications/certifications.json`, `docs/reference/tools/*.json`) |
| runtime-probed | Executed in this audit. | None |
| historical | Prior audit notes/prompt annotations. | Only for context and IDs |

## What was not run (operator constraint)

- No `bun test` and no individual test file.
- No `bun run check` or the full check chain.
- No live model provider and no dispatcher probe.
- No fixed-seed 365-day season.

Consequently: no claim of runtime success, no measured profitability and no
terminal-state durability claim. Source-derived arithmetic proves signs and
impossibilities (e.g. a 3-year transition cannot finish in a 365-day run), not
that a dispatcher path succeeds.

## Previously claimed fixes re-verified in current source

The entity acceptance test header says "Acceptance regressions for the
certification-auditor fixes (CA-01..CA-14)". Each claimed fix was checked in
current source rather than trusted from the test:

| Fix | Current source | Verdict |
|---|---|---|
| CA-01 Night audit uses catalog definitions and writes history | `auditCertificationsNight` receives `certificationsWithTransitional(ctx.certificationDefinitions)` (`finance/lending-night.ts:132-144`); writes `lastAuditYearIndex/Passed` and marker | Present |
| CA-02/13/14 sale handlers commit certification only on accepted sales | Sale handlers return `preAuditState` on downstream refusals (`markets-tool-sell-spot.ts:392,402`; similar in other handlers) | Present |
| CA-03 records backed by dated field/herd work | `certificationEvidenceCorroborated` + `certificationRecordHasEvidence` | Present |
| CA-04 premium prorated to enrolled acres | `certificationPremiumPct` acres/saleUnits branch | Present (the proration itself is CERT-11) |
| CA-05/12 audit terms discoverable, audits seeded | `get_certifications` terms; `certificationAuditFires` | Present |
| CA-06 derived status and actionable reinstatement deadline | `certificationStatus`, `namedDeadlines` reinstatement row | Present (stored-label divergence is CERT-13) |
| CA-07 local_csa outlet-gated | `certificationOutletMatches` + `sell_direct` flag | Present at one outlet (CERT-03) |
| CA-08 fraud fine deterministic and balanced | `settleCertificationFraudFines` | Present |
| CA-09 `compile_audit_packet` uses the seeded draw | `applyCertificationInspection` | Present (its side effects are CERT-08/CERT-09) |
| CA-10 certification NAV bucket | `scoring.ts:861-870` | Present (the proxy is CERT-07) |
| CA-11 transition deadline date and enabling tool | `observe-alerts.ts:1044-1060` | Present |

No previously claimed fix was found reverted. The earlier report's remaining
caveats (duplicate records, per-day schedule vs once-per-year Night audit,
local_csa outlet flag) are all re-confirmed open as CERT-01, CERT-02 and
CERT-03. The previous CERT-06 (prompt terms differ from catalog) is resolved:
the prompt's six rows now match the catalog exactly (3/25/18/3000, 0/35/9/1500,
0/20/8/1500, 0/20/10/1200, 0/10/12/800, 0/15/6/1000).

## Claim limits

- "Fully functional" is not claimed: several applicable gates fail (schema
  parity, observability, repeatability). The overall verdict is **Partially
  functional**.
- The economic result is **not established**. The arithmetic in
  [12-profit-repeatability.md](12-profit-repeatability.md) is source-derived
  from catalog constants and prices; it is not a season result and does not
  establish seed-1 or reference profitability.
- The audit-probability percentages are properties of one deterministic draw
  function; no statistical test was run.
- Absence claims (`hire_inspector`, cancel tool, `expiresAt` writer) rest on
  repository-wide searches of the current tree.
- Committed artifacts are dated evidence. Where an artifact and current source
  could disagree (e.g. the generated `reinstate_certification` schema), the
  source-static derivation is reported and the artifact is labelled.

## Documents

| File | Content |
|---|---|
| `README.md` | Index, verdict, counts |
| `01-identity-discovery.md` | Registry, schemas, six programs, no inspector |
| `02-real-effects-vs-records.md` | Premium reaches sale price; outlet gaps |
| `03-best-time-engage.md` | Transition lead time; eligibility discovery |
| `04-worst-time-audit-consequences.md` | Incomplete records, false claim, fines |
| `05-booking-lead-time-capacity.md` | No slots; on-demand packet; fee arithmetic |
| `06-pricing-reputation.md` | Premium/fee application; proration economics |
| `07-service-quality-gates.md` | Night audit, completeness, suspension |
| `08-cancellation-penalties-failure-modes.md` | No cancel; lapse; reinstatement |
| `09-fields-herds-machines-staff.md` | Records-based; no inventory/labour mutation |
| `10-settlement-ledger-nav.md` | Fee/fine/premium post once; NAV bucket |
| `11-standing-reputation.md` | Standing-neutral, flagged |
| `12-profit-repeatability.md` | Source arithmetic; repeat season |
| `13-invariants-guards-durability.md` | Invariants, guard paths, harness fault |
| `findings-and-fixes.md` | 18 findings with fixes and regression scenarios |
| `verification.md` | This document |

## Finding count reconciliation

Critical 1 (CERT-10) + High 4 (CERT-01, CERT-08, CERT-09, CERT-11) + Medium 8
(CERT-02, CERT-03, CERT-12, CERT-13, CERT-14, CERT-15, CERT-16, CERT-19) + Low 5
(CERT-04, CERT-05, CERT-07, CERT-17, CERT-18) = 18 open. CERT-06 resolved.
