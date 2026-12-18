# Stage 1 - Identity and catalog

- Persona: seed `1`, ruleset `realism_v1`, `standard` canonical opening, horizon 365 days / 1,460 ticks.
- Runtime: **not re-probed** (no runtime probe authorized). Verdict: **Pass with caveats**.

## Question

Is `local_csa` (Local / CSA, a 12% premium only on certification-requiring outlets) a real catalog program with an honest 365-day reachability claim, exposed to the agent?

## Evidence matrix

| # | Claim | Evidence class | Exact symbol | Result |
|---|---|---|---|---|
| 1.1 | The catalog carries `local_csa` with a 12% premium, 0 transition years, 10% audit, 800c/acre, 1 annual record and 9 covered crops | committed-artifact | `src/farmbench/catalog/data/certifications/certifications.json` (`id: local_csa`) | holds |
| 1.2 | The catalog shape is validated (premium 0..100, transition 0..10, audit 0..100, fee integer ≥0, annual integer ≥0, non-empty `crop_ids`) | source-verified | `src/farmbench/catalog/schemas.ts#CertificationDefinitionSchema` | holds |
| 1.3 | Covered crop and product ids must resolve against the crop and product catalogs | source-verified | `src/farmbench/catalog/loader.ts#assertCertificationReferences` | holds |
| 1.4 | Only one market channel declares `requires_certification`, and its value is the string `local_csa` | committed-artifact | `src/farmbench/catalog/data/markets/markets.json` `food_hub`; schema `src/farmbench/catalog/schemas.ts` (`requires_certification: Type.Optional(Type.String(...))`) | holds |
| 1.5 | `get_certifications` publishes `local_csa` with premium, fee, audit chance, annual records and `reachableThisRun` | source-verified | `src/farmbench/tools/registry/certification.ts#certificationToolEntries` (`availablePrograms`) | holds |
| 1.6 | The 365-day reachability claim is honest: a multi-year transition is flagged unreachable, `local_csa` is not | source-verified | `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun` (`transition_years * 365 > 365 - clock.day`) | holds |
| 1.7 | `get_programs` exposes certification state | source-verified | `src/farmbench/tools/registry/programs.ts#programsToolEntries`, `src/farmbench/engine/programs.ts` | **does not** - certification state is only on `get_certifications` (LCSA-14) |
| 1.8 | The namesake `direct_csa` channel requires `local_csa` | committed-artifact | `markets.json` `direct_csa` entry | **no** - it is uncertified at a 22% headline premium, while the requiring `food_hub` pays 8% (LCSA-08) |
| 1.9 | Exactly one registry entry per certification tool; no shadow/placeholder registration | source-verified | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (throws on duplicate names), `#PLACEHOLDER_TOOL_NAMES` | holds: `apply_certification` (75), `log_certification_record` (76), `get_certifications` (77), `reinstate_certification` (77.5) |

## Full trace

- **Public tool/action.** `get_certifications` (`certificationToolEntries`, order 77, domain `certification`, phase `'*'`, `readOnly: true`, no `available` predicate). `apply_certification` (order 75, phase `M/A/E`), `log_certification_record` (76, `M/A/E`), `reinstate_certification` (77.5, domain `compliance`, `M/A/E`).
- **Schema.** `apply_certification` declares a hand-written closed schema (`certification`, `certificationId`, `certification_id`, `program`, `acres`, `confirm`, `answers`, `notes`; `additionalProperties: false`). `log_certification_record` declares `applicationId`/`application_id`/`id`, `fieldId`/`field_id`, `herdId`/`herd_id`, `kind`/`recordKind`/`record_kind`, `day` (1..365), `yearIndex`/`year_index` (≥0), with no `required` list. `get_certifications` has no schema and takes no arguments.
- **Registration and availability predicate.** `TOOL_REGISTRY` sorts `certificationToolEntries` with every other group; `TOOL_BY_NAME` throws at module load on a duplicate. `availableToolsForState` applies no predicate and no prerequisite domain to these entries, so all four appear in their phases on the opening farm. `providerVisibleTools` does not hide them (not in `PLACEHOLDER_TOOL_NAMES`).
- **Handler.** `get_certifications` handler in `certification.ts` calls `definitionsFrom(context)` = `certificationsWithTransitional(context.catalog.certifications.certifications)` and maps every definition to `{id, name, category, transitionYears, premiumPct, premiumCarryoverOnly, feeCentsPerAcre, auditProbabilityPct, annualRecordRequirement, eligibleCrops, eligibleProducts, reachableThisRun}`.
- **Engine mutation.** None: read-only.
- **Scheduler/Night caller.** None.
- **Persisted state and invariants.** None written. On the write side the application record is `src/farmbench/engine/state/compliance-state.ts#CertificationApplicationState` (id, certificationId, status, startedAt, certifiedAt, expiresAt, acres, feeCents, recordCount, records, lastAuditYearIndex, lastAuditPassed, suspendedUntilDay/YearIndex), validated by `src/farmbench/engine/state/invariants-extra.ts#assertCertifications` from `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- **Observation/alert.** The welfare and grass-fed cards are dedicated; `local_csa` appears only in the generic `salesView.credentials.certifications` slice of `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`.
- **Ledger/NAV settlement.** No settlement in this stage. The fee path (`apply_certification`) debits `marketing` and credits `cash`; `src/farmbench/engine/scoring.ts#collectRawSums` adds `+feeCents` for a certified application and `-feeCents` for a suspended one to `certificationNavCents` (see LCSA-04).

## Findings

- **LCSA-08 (Medium).** The only outlet requiring `local_csa` is `food_hub` (8% headline, 4% at standing 50), while the channel literally named "Direct / CSA share" pays 22% headline (11% at standing 50) with no certification. The certification's identity and its economic incentive point at different channels.
- **LCSA-14 (Low).** `get_programs` carries no certification rows and observation has no `local_csa` card (only `welfare_certified` and `grass_fed`); discovery and recovery depend entirely on `get_certifications` and the generic credentials slice.
