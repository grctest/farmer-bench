# Stage 1: Identity and profile — lacewing

Entity: `lacewing` (Lacewing, efficacy 0.3, 2,200 cents/acre, 35 days, targets soybean_aphid, corn_rootworm). Verdict for this stage: **Fully functional (with Low provenance/schema findings F7 and F9)**.

**Audit posture.** Source-only, no runtime probe. Persona: AI agent running one 365-day `standard`-ruleset season, opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), fixed seed `3`, horizon 365 days, choosing a Lacewing release instead of a chemical spray. No `bun test`, no full `check` chain, no dispatcher probe, no model provider. Runtime behavior is **not re-probed**; committed artifacts are dated evidence only.

**Evidence labels.** `source-verified` = read from current `src/farmbench`; `committed-artifact` = checked-in dated JSON/doc; `runtime-probed` = none in this audit; `historical` = prior reports/CHANGELOG (context only). Every material claim below carries one label.

**Gate legend.** Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.


## Evidence matrix

| Claim | Source symbol / artifact | Evidence class | Gate | Result |
|---|---|---|---|---|
| `BENEFICIAL_PROFILES` publishes lacewing with contracted values | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` (16-49) | source-verified | Exposed / Effective | PASS |
| `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` and `MIN_SUPPRESSION = 0.4` | `beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD`, `#MIN_SUPPRESSION` (55-58) | source-verified | Exposed | PASS |
| Scouting/observation exposes the profile and names the release tool | `observe.ts#buildObservation` (247-255), `field-work.ts#scout_field` (403) | source-verified | Observable | PASS |
| Provisional efficacy provenance is not published | `catalog/provisional.ts#PROVISIONAL_REGISTER`; grep for lacewing in catalog/validity | source-verified | Observable | FAIL (F7) |

## Identity and profile

`BENEFICIAL_PROFILES.lacewing` is present with `name: 'Green lacewings'`, `targetPestIds: [soybean_aphid, corn_rootworm]`, `efficacy: 0.3`, `costCentsPerAcre: 2200` and `persistenceDays: 35` (beneficials.ts:17-48). `BeneficialId` is the key union (52) and `isBeneficialId` (61-63) is the single validator used by both tool handlers. The constants 6 and 0.4 are at lines 55 and 58. `get_observation` publishes every profile with `enablingTool: 'release_beneficials'` (observe.ts:247-255), so the agent can price the release before acting. The target pest ids are real `pests.ts#PEST_PROFILES` entries (soybean: soybean_aphid, white_mould, waterhemp; corn: corn_rootworm, gray_leaf_spot, waterhemp).

The code calls the efficacy bands 'provisional' (beneficials.ts:14) but no `PROVISIONAL_REGISTER` row, source binding, tolerance or observation-level provisional flag exists for lacewing; provenance is invisible (F7, Low). This does not block identity recognition.

## Full trace (source-verified unless labelled)

1. **Registry / exposure** — `tools/registry.ts#TOOL_REGISTRY` (401) sorts all domain entries and asserts unique names (453-462). `release_beneficials` is registered once at `tools/registry/field-work.ts#fieldWorkToolEntries` (1243-1292), `domain: field_work`, `action: release_beneficials`, `phase: M/A/E`, no `placeholder`; `providerVisibleTools` (541-543) and `exportToolSchemas` (607-634) publish it. A second release path is `manage_greenhouse action=beneficials` (`tools/registry/greenhouse.ts#greenhouseToolEntries`, 121-176).
2. **Schema** — generated closed fallback (`tools/registry.ts#withRequiredArgs`, 373-394; `input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS`, 310-312). Committed artifact `docs/reference/tools/field-work-18.json` shows `fieldId`, `field_id`, `beneficialId`, `beneficial_id`, `beneficial`, `action`, `additionalProperties: false` and **no** `required` group (`REQUIRED_TOOL_ARGS` at registry.ts:272-331 omits this tool — F9). `normalizeToolArgKeys` mirrors `beneficial_id -> beneficialId` (`registry-types.ts#TOOL_ARG_ALIASES`, 275).
3. **Availability** — `tools/registry.ts#availableToolsForState` (519-538) filters by phase via `registry-types.ts#isToolAvailableInPhase` (143) and domain prerequisites. This tool declares no `available`/`prerequisite`, so `field_work` is reachable from the canonical opening in morning/afternoon/evening.
4. **Dispatcher** — `runner/dispatcher.ts#invokeTool` (805) -> `#invokeToolCore` (888) -> `runner/tool-validation.ts#validateToolArgs` (39) at 1191, `normalizeToolArgKeys` at 1409, then handler invocation. Unregistered result codes become `HARNESS_ERROR` at 1430-1442 (F3).
5. **Handler** — `field-work.ts:1249-1290` validates `isBeneficialId`, calls `releaseBeneficials`, returns `costCents` and crop-relevant `suppression`; rejection codes pass through unchanged.
6. **Engine mutation** — `engine/beneficials.ts#releaseBeneficials` (72-131): field/profile lookup, cap check on retained records, cash check, dated `BeneficialRelease`, balanced ledger post (`crop_protection` debit / `cash` credit), `finance.cashCents` recomputed from ledger, `state.fields` updated. No inventory lot is touched (F4).
7. **Scheduler / Night** — no work order is created; the action is synchronous. `engine/tick.ts#runTick` (80-106) advances the phase, runs `createAgronomySystem` (`engine/agronomy.ts#createAgronomySystem`, 670-709; wired at `engine/systems.ts:186`) and then `assertStateInvariants`. No code prunes expired releases; expiry is evaluated read-time by `releasedYearIndex === clock.yearIndex && clock.day >= releasedDay && clock.day <= untilDay`. Spraying clears active releases at `crop-operations.ts:756-771`.
8. **Suppression math / settlement seam** — `agronomy.ts#fieldPestQuality` (464-529) receives `beneficialFactor` from `agronomy.ts#fieldPestSuppression` (368-380) -> `beneficials.ts#cropRelevantBeneficialSuppression` (177-189) -> `beneficials.ts#beneficialSuppression` (192-218), called at `agronomy.ts:1061-1065` inside the live agronomy system. `beneficialFieldFactor` (135-159) also delegates to `beneficialSuppression` and reaches `fieldPestQuality` from the `scout_field` read at `field-work.ts:459-476`.
9. **Observation** — `engine/observe.ts#buildObservation` (2170) publishes static `catalogues.beneficials` with `enablingTool: 'release_beneficials'` (247-255). `scout_field` data (field-work.ts:541-642) and `get_profit_levers` (`profit-opportunities.ts#visibleProfitOpportunities`, 115-119) advertise the action. No observation reads `field.beneficials` (F5).
10. **Ledger / NAV / invariants** — `engine/ledger.ts#postLedgerEntry` posts balanced entries; `invariants.ts:906-907` requires ledger cash to equal `finance.cashCents`; `assertCropAnimalCareState` (`invariants.ts:112` -> `invariants-extra.ts:329-365`) caps retained releases at 6 and validates id/date shape but not id uniqueness (F6). `scoring.ts#scoreFarmRun` / `#computeNav` consume cash through the normal NAV buckets; there is no dedicated beneficial asset bucket.


## Stage conclusion

Identity, price, persistence, target list, cap and floor constants are source-present and provider-visible. Only the Low provenance/schema findings remain.
