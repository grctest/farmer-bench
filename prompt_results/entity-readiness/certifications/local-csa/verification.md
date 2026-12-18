# Verification - local CSA

- Persona: seed `1`, ruleset `realism_v1`, `standard` canonical opening, horizon 365 days / 1,460 ticks.
- Audit mode: read-only. No `bun test`, no check chain, no live model provider, no dispatcher probe, no `lat locate` semantic search (direct reads were used). No source, test, catalog, configuration or `lat.md/` file was modified.

## Method

1. Read every non-test Markdown directly under `lat.md/`, plus `README.md` and `CHANGELOG.md`, as the prompt requires.
2. Re-derived reality from current source: `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY`, `availableToolsForState`, `providerVisibleTools`), then each `local_csa`-relevant handler and engine symbol, then the Night caller, observation, scoring and invariant.
3. Formed findings before consulting the prior report in this folder. The prior report was then read only to preserve the two prior IDs it could establish (CER-02, CER-12); its claims were not trusted and several are superseded (its README lists LCSA findings that its own findings file does not document).
4. Cross-checked the committed catalog JSON, schema, and committed tests as **committed-artifact** evidence; none was re-executed.

## What was and was not done

| Check | Done? | Evidence class |
|---|---|---|
| Source read of every certification symbol named in the prompt | yes | source-verified |
| Catalog/profile values read | yes | committed-artifact |
| Tool registration/availability predicates read | yes | source-verified |
| Night/scheduler/observation/scoring wiring traced | yes | source-verified |
| Invariant coverage read | yes | source-verified |
| Committed tests read | yes (4 files mention `local_csa`) | committed-artifact |
| Committed reference artifact read | yes (`docs/reference/scripted-year-baseline.json`) | committed-artifact |
| `bun test` / check chain | **no** | - |
| Live model provider | **no** | - |
| Fixed-seed dispatcher probe | **no** (no operator authorization) | - |
| 365-day run | **no** | - |

## Finding verification matrix

| Finding | Verified against | Confidence | Would be falsified by |
|---|---|---|---|
| CER-02 (High) | `certificationPremiumPct` rate expression, all `saleUnits` callers, source arithmetic in stage 8 | high for the arithmetic; medium for economic intent | a cumulative cap elsewhere in state (none exists) or a caller passing acres as `saleUnits` |
| LCSA-01 (High) | `reinstateCertification` body | high | a spread of `application` that I missed |
| LCSA-02 (Medium) | `suspendCertification`, audit writers, both `enablingTool` branches, deadline loop | high | a notice writer elsewhere (searched `certification` in observe-alerts/observe-views) |
| LCSA-03 (Medium) | `applyCertificationInspection`, `compile_audit_packet` | high | a violation/fine posted inside `suspendCertification` (it is not) |
| LCSA-04 (Medium) | `collectRawSums`, `assembleNav`, haircut table, basis labels, `marketing` account type | high for the numbers; medium for intent (the design comment is self-contradictory) | a documented policy that the fee is an intangible at par |
| LCSA-05 (Medium) | `certificationRecordsComplete`, `certificationRecordHasEvidence`, `recordCertificationPractice` | high | a dedupe or coverage check in a caller (none) |
| LCSA-06 (Medium) | `salesView`, `get_certifications`, `market-channels` sale data | high | an acres field elsewhere in the readouts (searched) |
| LCSA-07 (Medium) | both functions, worked boundary example | high | a boundary conversion hidden in `certifiedAt` (expected does not read it) |
| LCSA-08 (Medium) | `markets.json` channel rows | high for facts; judgment for the fix | a `requires_certification` field on `direct_csa` |
| CER-12 (Low) | `certificationOutletMatches`, committed tests, all `resolveCertificationSale` call sites | high | a live caller passing the boolean (none today) |
| LCSA-09 (Low) | `seededAuditSchedule`, audit marker check | high for mechanics; lower for severity | a marker written only on a fired draw (it is written first) |
| LCSA-10 (Low) | `namedDeadlines`, finance obligations loop, writers of `expiresAt` | high | an `expiresAt` writer elsewhere (searched) |
| LCSA-11 (Low) | `apply_certification` schema, `AUDITED_TOOL_ARG_KEYS`, `log_certification_record` schema | high | a required-alternatives projection applied to this hand-written schema |
| LCSA-12 (Low) | `settleCertificationFraudFines`, `recordViolation` | high | a caller passing the caught ids (it does not) |
| LCSA-13 (Low) | state type doc, invariant, acres check | high | additional invariant checks in another module |
| LCSA-14 (Low) | observation views, programs tool | high | a generic certification card I did not recognise |
| LCSA-15 (Low) | `paidPct` expression | high | per-application pricing elsewhere (none) |

## Committed-artifact caveats

- `docs/reference/scripted-year-baseline.json` contains one certification scenario (`certification_welfare_sale`, seed `1`). It enrols `organic_transitional` on 10 acres and sells corn at spot; it does **not** exercise `local_csa`, the `food_hub` outlet or the 12% premium. Its profit (8,148c) cannot be attributed to a certification premium.
- `tests/unit/engine/labour-verification-apiary.test.ts` calls `log_certification_record` with only `applicationId`, which current source rejects as `VALIDATION_ERROR`. Its later assertion that the audit packet passes would then depend on a seeded audit miss. The test was not run; treat that committed evidence as potentially stale rather than proof of current behaviour.
- The committed test `tests/unit/admin-fixes-certification.test.ts` pins `certificationOutletMatches(csa, true) === true`, i.e. it encodes the boolean contract described in CER-12 rather than the catalog-id contract.

## Verdict summary

- Overall: **Partially functional**.
- Technical support: **Partially functional** - every named symbol is live, but the record/recovery/audit-surface defects above are material.
- Economics: **Not established** - no fixed-seed run was executed, and source arithmetic shows the premium is per-call prorated (≈0.07% on a bulk corn sale, 12% uncapped when split).

What would change the verdict: an authorized fixed-seed 365-day probe that enrolls `local_csa`, files records, sells multiple quantities through `food_hub`, and records cash/NAV before and after each sale; plus a forced-audit probe for suspension and reinstatement. Neither is authorized in this audit.
