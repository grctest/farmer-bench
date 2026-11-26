# Findings and fixes — parasitic_wasp

Severity-ranked, source-verified findings. `runtime-probed` evidence is absent by operator constraint. Every finding names an exact file/symbol fix and positive and negative regression scenarios.

## F1 — Critical: Retired releases permanently consume the six-release cap (second season impossible)

**Evidence and class.** src/farmbench/engine/beneficials.ts#releaseBeneficials (85-88) counts all retained field.beneficials, including expired records; grep shows no tick/year-boundary pruner (only crop-operations.ts:756-771 clears on spray). Six releases in year 0 block every year-1 release with RECORD_CAP_EXCEEDED, contradicting the winter-kill comment at beneficials.ts:70-71. Source-verified.

**Exact fix.** Cap on active releases only (filter by year/day/untilDay inside releaseBeneficials) and prune expired records in the tick or year-boundary pass; keep assertCropAnimalCareState consistent with the new rule.

**Regression — positive.** release parasitic_wasp in year 1 after six year-0 releases have expired succeeds.

**Regression — negative.** six currently active releases still return RECORD_CAP_EXCEEDED with no cash or record change.

## F2 — High: Primary release tool has no target-pest / crop gate

**Evidence and class.** src/farmbench/tools/registry/field-work.ts#release_beneficials (1249-1265) validates only the beneficial id; cropRelevantPestIds is never consulted. The relevance gate exists only in src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries (146-158). An agent can pay 2,600 cents/acre for parasitic_wasp on a crop whose pest guilds it does not target; the factor then stays exactly 1. Source-verified.

**Exact fix.** Add a cropStand + cropRelevantPestIds target check to the field-work release handler (or to releaseBeneficials), returning a registered code before any ledger write.

**Regression — positive.** parasitic_wasp on a crop whose PEST_PROFILES include a targeted guild passes and lowers the factor.

**Regression — negative.** parasitic_wasp on a crop with no targeted guild is rejected with unchanged cash, ledger and fields.

## F3 — High: Greenhouse incompatible-beneficial rejection degrades to HARNESS_ERROR

**Evidence and class.** src/farmbench/tools/registry/greenhouse.ts:155 emits INCOMPATIBLE_BENEFICIAL, which is absent from src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES; src/farmbench/runner/dispatcher.ts:1430-1442 converts unregistered codes to HARNESS_ERROR. A legitimate domain refusal is therefore reported as a harness fault. Source-verified.

**Exact fix.** Register INCOMPATIBLE_BENEFICIAL in TOOL_RESULT_CODES and DOMAIN_REJECTION_CODES in tool-codes.ts so toolStatusForCode returns 'rejected'.

**Regression — positive.** incompatible greenhouse release yields status 'rejected' with the code on the wire.

**Regression — negative.** no HARNESS_ERROR telemetry is recorded for the call.

## F4 — High: No persisted input lot is consumed by a release

**Evidence and class.** src/farmbench/engine/beneficials.ts#releaseBeneficials (89-95) checks cash only; there is no inventory/lot argument, decrement or shortfall code. The advertised opportunity says only 'cash and a field' (profit-opportunities.ts:115-119). The contract's 'insufficient inventory' failure mode does not exist. Source-verified.

**Exact fix.** Require and decrement a persisted beneficial-input lot in releaseBeneficials (catalog product + inventory seam), returning a registered code before the ledger write; or explicitly amend the contract to cash-only.

**Regression — positive.** release decrements the lot once and posts cash.

**Regression — negative.** absent/empty lot returns a specific rejection with no cash, ledger or lot change.

## F5 — Medium: Active releases, days remaining and suppression are hidden from observation

**Evidence and class.** src/farmbench/engine/observe.ts#buildObservation:247-255 publishes only static BENEFICIAL_PROFILES and enablingTool. scout_field returns pest/quality data with no field.beneficials projection (field-work.ts:541-642) and uses only the highest-pressure pest profile (field-work-advisory.ts#pestProfileForCrop), which can differ from settlement's min-over-crop-pests. The release tool description promises 'release id' but its data omits it (1248 vs 1274-1287). Source-verified.

**Exact fix.** Add an active-release array (id, beneficialId, targetPestIds, releasedDay/untilDay, daysRemaining, suppression, next enabling tool) to field status/scout projections, align the scout pest choice with cropRelevantBeneficialSuppression, and include result.releaseId in the response.

**Regression — positive.** after a release, get_field_status/scout_field disclose id, target, days remaining and the same factor settlement uses.

**Regression — negative.** no release yields an empty array and no enabling tool to release again.

## F6 — Medium: Release ids can collide across fields; canonical unique-id helper is unwired

**Evidence and class.** src/farmbench/engine/beneficials.ts:97 builds BEN-<yearIndex>-<day>-<releases.length+1> from a per-field counter; src/farmbench/core/ids.ts#uniqueBeneficialReleaseId (217-221) has no live caller (grep: one match). invariants-extra.ts:350-365 does not check release-id uniqueness. Source-verified.

**Exact fix.** Use uniqueBeneficialReleaseId with ids taken across all fields in releaseBeneficials and add a uniqueness assertion to assertCropAnimalCareState.

**Regression — positive.** two fields releasing on the same day get distinct ids.

**Regression — negative.** a duplicated id is rejected by the invariant rather than silently persisted.

## F7 — Low: Provisional efficacy provenance is not visible

**Evidence and class.** beneficials.ts:14 labels BENEFICIAL_PROFILES 'provisional efficacy bands', but catalog/provisional.ts#PROVISIONAL_REGISTER has no parasitic_wasp entry and catalog/source-register.ts, calibration-registry.ts and validity/ contain no beneficial mention (grep). No owner, issue, tolerance, source binding or observation-level provisional flag exists. Source-verified.

**Exact fix.** Add parasitic_wasp-efficacy (and cost/persistence) rows to PROVISIONAL_REGISTER with owner/issue/tolerance/source, and expose a provisional flag/sourceId in observe.ts catalogues.beneficials.

**Regression — positive.** untaggedProvisional reports the constant tagged and observation shows provenance.

**Regression — negative.** removing the entry is flagged by assertProvisionalCoverage.

## F8 — Low: Stale documentation and an absent cited symbol

**Evidence and class.** lat.md/precision-agronomy.md:41 says beneficialFieldFactor scales fieldPestQuality; the live settlement caller is actually fieldPestSuppression -> cropRelevantBeneficialSuppression (agronomy.ts:1061). The prompt cites agronomy.ts#cropRelevantBeneficialSuppression, which has no definition there (only an import at agronomy.ts:20 and a call at 379); it lives in beneficials.ts#cropRelevantBeneficialSuppression. Source-verified plus committed-artifact (lat.md).

**Exact fix.** Update lat.md/precision-agronomy.md to link fieldPestSuppression as the live settlement seam and beneficialFieldFactor as the shared advisory math path; correct external citations to beneficials.ts#cropRelevantBeneficialSuppression.

**Regression — positive.** docs name the live symbol and lat check passes.

**Regression — negative.** a citation to agronomy.ts#cropRelevantBeneficialSuppression is flagged as unresolved by symbol validation.

## F9 — Low: release_beneficials schema declares no required arguments

**Evidence and class.** tools/registry.ts#REQUIRED_TOOL_ARGS (272-331) omits release_beneficials; committed artifact docs/reference/tools/field-work-18.json shows required absent. Missing fieldId/beneficialId surface as UNKNOWN_FIELD/UNKNOWN_PRODUCT from the handler rather than VALIDATION_ERROR. Committed-artifact + source-verified.

**Exact fix.** Add [['fieldId','field_id'], ['beneficialId','beneficial_id']] to REQUIRED_TOOL_ARGS for release_beneficials and regenerate the committed tool schema.

**Regression — positive.** missing args produce VALIDATION_ERROR at validateToolArgs.

**Regression — negative.** both aliases are accepted and the handler still runs.

