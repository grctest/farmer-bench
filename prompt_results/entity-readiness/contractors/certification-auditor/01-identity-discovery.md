# Stage 1 - Identity, service ID and discovery

Audit context: seed `farmbench-audit-certification-auditor-02`; ruleset
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No runtime
probe (not re-probed).

## Gate

Exactly one registry entry per tool; correct phase/domain; provider-visible;
exported schema admits every handler action, argument, alias and required
alternative; no placeholder or shadow registration. The six programs must be
resolvable with the exact transition years, audit probabilities, premiums and
per-acre costs, and there must be **no `hire_inspector` tool** (audits are
seeded, not booked).

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Six programs, exact terms | `src/farmbench/catalog/data/certifications/certifications.json:3-145`: organic 3 y / 25 % / 18 % / 3,000 c; organic_transitional 0 / 35 / 9 / 1,500; welfare_certified 0 / 20 / 8 / 1,500; grass_fed 0 / 20 / 10 / 1,200; local_csa 0 / 10 / 12 / 800; pollinator_friendly 0 / 15 / 6 / 1,000 | source-verified |
| Catalog validation | `src/farmbench/catalog/certifications.ts#parseCertificationCatalog` rejects duplicate ids and crop ids outside `CROP_IDS`; `src/farmbench/catalog/schemas.ts` bounds transition 0-10, audit/premium 0-100, integer fee and annual requirement | source-verified |
| No `hire_inspector` | Repository search (`src/`, catalog, tool reference) finds no tool, handler, alias, schema or placeholder named `hire_inspector`; the only assertions are `tests/unit/entity-readiness/contractors-certification-auditor.test.ts:191` and documentation | source-verified (absence); test committed-artifact |
| Enrollment registered once | `src/farmbench/tools/registry/certification.ts:83-253` `apply_certification` (order 75, domain `certification`, phase `M/A/E`) | source-verified |
| Record tool registered once | `src/farmbench/tools/registry/certification.ts:258-388` `log_certification_record` (order 76, `certification`, `M/A/E`) | source-verified |
| Query tool registered once | `src/farmbench/tools/registry/certification.ts:393-507` `get_certifications` (order 77, `certification`, phase `*`, `readOnly: true`) | source-verified |
| Reinstatement registered once | `src/farmbench/tools/registry/compliance.ts:1042-1187` `reinstate_certification` (order 77.5, **domain `compliance`**, `M/A/E`) | source-verified |
| No aliases/shadow entries | `src/farmbench/tools/registry.ts:908-917` `TOOL_BY_NAME` throws on a duplicate name at module load; `TOOL_NAME_ALIASES` (`:936-940`) holds only consultation and env-name aliases, none certification-related | source-verified |
| Provider-visible | `src/farmbench/tools/registry.ts:968-970` `providerVisibleTools` filters `placeholder !== true && agentSafe !== false`; all four entries are admitted | source-verified |
| Exported schemas | `src/farmbench/tools/registry.ts:1157-1217` `exportToolSchemas`; apply/log carry hand-written closed schemas (`docs/reference/tools/certification.json`), get/reinstate get generated fallbacks (`src/farmbench/tools/registry.ts:435-465` `fallbackInputSchema`) | source-verified; committed-artifact |
| Schema vs handler | apply admits certification/certificationId/certification_id/program/acres/confirm plus `answers`/`notes`; `answers` is audited `unsupported` and rejected at the boundary (`src/farmbench/tools/input-schema-fallbacks.ts:548-560`, `src/farmbench/runner/tool-validation.ts:134-160`); reinstate's generated schema omits the `id` alias the handler reads (`src/farmbench/tools/registry/compliance.ts:1050-1055`) | source-verified (CERT-04) |
| Audits seeded, not booked | `apply_certification` and `get_certifications` descriptions say so; `src/farmbench/engine/certifications.ts:630-649` `certificationAuditFires` is a pure seeded draw | source-verified |
| Inspection-adjacent surface | `src/farmbench/tools/registry/labor.ts:1863-1934` `compile_audit_packet` (domain `labor`, undocumented in `lat.md`) can trigger the certification draw; there is no `hire_inspector` equivalent | source-verified (CERT-05, CERT-09) |

## Full trace

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool/action | `apply_certification`, `log_certification_record`, `get_certifications`, `reinstate_certification`; no `hire_inspector` | source-verified |
| Exact schema | apply: object, `additionalProperties: false`, declared properties certification/certificationId/certification_id/program/acres (number > 0)/confirm/answers/notes; the provider export canonicalizes alias pairs (e.g. keeps `certification_id`, drops `certificationId`), while dispatch re-admits both through `aliasExpandedSchema` (`registry.ts:416-432`). log: applicationId/application_id/id, fieldId/field_id, herdId/herd_id, kind/recordKind/record_kind, day (1-365), yearIndex/year_index (>= 0), likewise canonicalized. get: generated read schema. reinstate: generated mutation schema with applicationId/application_id and many common keys, no `id` | source-verified |
| Registration / availability predicate | No `available` or `prerequisite` on any of the four entries; `src/farmbench/tools/registry.ts:1054-1088` `availableToolsForState` applies phase plus those predicates; get is `*`, the other three are `M/A/E` | source-verified |
| Handler | `src/farmbench/tools/registry/certification.ts` (three entries); `src/farmbench/tools/registry/compliance.ts:1042-1187` (reinstate) | source-verified |
| Engine mutation | `src/farmbench/engine/certifications.ts#createCertificationApplication` (:852-888), `#recordCertificationPractice` (:891-926), `#reinstateCertification` (:974-1015) | source-verified |
| Scheduler/Night caller | None for discovery; the Night audit is `src/farmbench/engine/finance/lending-night.ts:132-144` inside the `finance` TickSystem | source-verified |
| Persisted state and invariants | `extendedSystems.certifications.applications` (`src/farmbench/engine/state/compliance-state.ts:19-41`); `src/farmbench/engine/state/invariants-extra.ts#assertCertifications` (:900-955) via `assertStateInvariants` | source-verified |
| Observation / alert | `get_certifications` readout; `src/farmbench/engine/observe-views.ts:1622-1658` credentials slice; `src/farmbench/engine/observe-alerts.ts:759-781` expiry/reinstatement and `:1044-1060` transition deadlines | source-verified |
| Ledger / NAV settlement | None in discovery; enrollment fee and reinstatement fee are in stages 5/8; NAV bucket `certificationNavCents` in stage 10 | source-verified |
| Exact source symbols | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`; `src/farmbench/tools/registry/certification.ts#certificationToolEntries`; `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` | source-verified |
| Evidence class | source-verified (no runtime probe) | - |

## Assessment

**Pass for identity, with two discovery gaps.** All six programs resolve from
the catalog with the exact published terms, and enrollment, record, query and
reinstatement tools are each registered once and provider-visible. There is no
`hire_inspector` tool anywhere: audits are seeded engine draws, which is a
deliberate design decision. The gaps are that `reinstate_certification` lives
in the `compliance` domain (not `certification`) with a generated schema that
omits the `id` alias, `apply_certification` advertises an `answers` argument the
boundary rejects and an unread `notes` argument (CERT-04), and an agent looking
for "the auditor" finds no named certification-inspector surface at all - only
`compile_audit_packet` in the labor domain, which can trigger the audit but is
not documented as an auditor tool (CERT-05, CERT-09).
