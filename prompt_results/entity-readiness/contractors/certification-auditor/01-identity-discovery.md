# 1. Identity, service ID and discovery

**Stage verdict: PASS (source-verified) with a documented discovery gap — there is no `hire_inspector` tool.**

The six programs resolve with the published terms, the certification tools are registered exactly once and provider-visible, and audits are seeded rather than booked. The absent inspector is a discovery gap in the counterparty identity, not a registration bug.

## Trace

| Element | Finding | Source symbol | Evidence |
|---|---|---|---|
| Program catalog | Six ids (`organic`, `organic_transitional`, `welfare_certified`, `grass_fed`, `local_csa`, `pollinator_friendly`) with exact transition/audit/premium/fee/annual-record values | `src/farmbench/catalog/data/certifications/certifications.json`; `src/farmbench/catalog/certifications.ts#parseCertificationCatalog` (unique ids, crop ids validated) | committed-artifact + source-verified |
| Transitional fallback | `certificationsWithTransitional` appends the hardcoded definition only when the catalog lacks it; shipped catalog already has it → no duplicate | `src/farmbench/engine/certifications.ts#certificationsWithTransitional` | source-verified |
| Public tools | `apply_certification` (domain `certification`, phase `M/A/E`), `log_certification_record` (certification, `M/A/E`), `get_certifications` (certification, `*`, readOnly), `reinstate_certification` (compliance, `M/A/E`, generated schema), `compile_audit_packet` (labor, `M/A/E`) | `src/farmbench/tools/registry/certification.ts#certificationToolEntries`; `src/farmbench/tools/registry/compliance.ts`; `src/farmbench/tools/registry/labor.ts` | source-verified |
| Registration | `TOOL_REGISTRY` index `TOOL_BY_NAME` throws on duplicate names; no placeholder flag; `isAgentAdmitted` true for all | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools` | source-verified |
| Provider schema export | `exportToolSchemas()` maps admitted provider-visible tools, aliases included; the four certification tools appear once each, no certification aliases in `TOOL_NAME_ALIASES` | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Schema parity | `apply_certification` closed schema admits `certification`, `certificationId`, `certification_id`, `program`, `acres`, `confirm` (plus ignored `answers`/`notes`); `log_certification_record` admits application id aliases, field/herd ids, `kind`/`recordKind`/`record_kind`, `day` 1..365, `yearIndex`/`year_index`; `get_certifications` closed; `reinstate_certification` generated fallback admits `applicationId`/`application_id`/`id` via `COMMON_TOOL_ARG_KEYS` | `certification.ts` inputSchemas; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | source-verified |
| Availability | `availableToolsForState` offers the cert tools in their declared phases; none has a `prerequisite` domain or `available` predicate, so a correct agent can reach them from the default opening state | `src/farmbench/tools/registry.ts#availableToolsForState`; `src/farmbench/engine/active-domains.ts#activeDomains` | source-verified |
| Inspector | No `hire_inspector`, `request_inspection` or `book_inspection` tool, alias, handler or capacity table exists. `compile_audit_packet` is a labor-domain packet tool that triggers the seeded draw, not a booked inspector. | `rg -n "hire_inspector" src/` → no tool; tool-name inventory | source-verified |
| Eligibility readout | `get_certifications.availablePrograms` returns transition years, premium, fee/acre, audit probability, annual record requirement, eligible crops/products, `reachableThisRun`; observation mirrors it | `certification.ts#get_certifications`; `src/farmbench/engine/observe-views.ts` | source-verified |

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed (single entry, right phase/domain, provider-visible) | PASS | source-verified | Four tools + packet tool; no duplicate or shadow registration |
| Reachable (no hidden prerequisites) | PASS | source-verified | No `available` predicate; `certification` is a tool domain, not a state domain gate |
| Executed (dispatcher validation routes to real handler) | PASS (source-read) | source-verified | Handlers mutate real state; dispatch not runtime-probed |
| Effective (terms change behaviour) | PASS | source-verified | Program terms feed sale resolution and audit draw |
| Observable (terms + eligibility discoverable) | PARTIAL | source-verified | Terms discoverable; practice readiness not previewed (CA-07) |
| Settled/durable | PASS | source-verified | Enrolment fee posts to ledger; state persists |
| Repeatable/economical | NOT VERIFIED | — | No runtime probe |
| Inspector identity completeness | GAP | source-verified | No bookable inspector; audits are seed-derived only |

**Findings touched:** CA-07 (practice-readiness preview), CA-12 (schema advertises ignored keys), CA-14 (transitional-definition consistency).
