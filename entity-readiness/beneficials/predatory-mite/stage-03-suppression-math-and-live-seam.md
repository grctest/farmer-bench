# Stage 3: Suppression math and the live seam — predatory_mite

Entity: `predatory_mite` (Predatory mite, efficacy 0.25, 2,000 cents/acre, 28 days, targets gray_leaf_spot). Verdict for this stage: **Fully functional (live seam reaches settlement; only Low doc drift F8)**.

**Audit posture.** Source-only, no runtime probe. Persona: AI agent running one 365-day `standard`-ruleset season, opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), fixed seed `3`, horizon 365 days, choosing a Predatory mite release instead of a chemical spray. No `bun test`, no full `check` chain, no dispatcher probe, no model provider. Runtime behavior is **not re-probed**; committed artifacts are dated evidence only.

**Evidence labels.** `source-verified` = read from current `src/farmbench`; `committed-artifact` = checked-in dated JSON/doc; `runtime-probed` = none in this audit; `historical` = prior reports/CHANGELOG (context only). Every material claim below carries one label.

**Gate legend.** Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.


## Evidence matrix

| Claim | Source symbol / artifact | Evidence class | Gate | Result |
|---|---|---|---|---|
| `beneficialSuppression` defined with target filtering and MIN_SUPPRESSION floor | `beneficials.ts#beneficialSuppression` (192-218) | source-verified | Effective | PASS |
| Live settlement chain reaches `fieldPestQuality` | `agronomy.ts#fieldPestSuppression` (368-380) called at `agronomy.ts:1061-1065` -> `beneficials.ts#cropRelevantBeneficialSuppression` (177-189) | source-verified | Executed / Effective | PASS |
| Single-release factor survives the crop-relevant Math.min | `cropRelevantBeneficialSuppression` (184-187), `pests.ts#PEST_PROFILES` | source-verified | Effective | PASS (0.75) |
| `beneficialFieldFactor` shares the same math from scouting | `beneficials.ts#beneficialFieldFactor` (135-159), `field-work.ts:459-476` | source-verified | Observable | PASS |
| Stale doc / absent agronomy symbol definition | `lat.md/precision-agronomy.md:41`; `agronomy.ts:20,379` | committed-artifact + source-verified | docs | FAIL (F8) |

## Suppression math and the live seam

The live path is real and consequential: `runTick` -> `createAgronomySystem` -> `fieldPestQuality(..., beneficialFactor = fieldPestSuppression(field, cropId, clock), ...)` (agronomy.ts:1033-1076). `fieldPestSuppression` delegates to `cropRelevantBeneficialSuppression`, which calls `beneficialSuppression`. `beneficialFieldFactor` also delegates to `beneficialSuppression` when a pest id is supplied and is used by `scout_field`; it is the advisory read sharing the same math, not the settlement caller. The prompt's cited `agronomy.ts#cropRelevantBeneficialSuppression` is an import/call, not a definition — the definition is in `beneficials.ts` (F8).

**The factor is effective.** `cropRelevantBeneficialSuppression` starts at 1 and takes `Math.min` over crop-relevant pest ids; `beneficialSuppression` returns 1 for pests with no targeting release, and `Math.min(1, x) = x` for x < 1. Hence the strongest targeted guild's reduction survives, matching the 'strongest active release' contract. Gray leaf spot is a disease profile with cropIds ['corn', 'corn_early'] (pests.ts#PEST_PROFILES), so it is crop-relevant on corn. beneficialSuppression(gray_leaf_spot) = 0.75; the other two guilds return 1; Math.min preserves 0.75 — the smallest uplift of the four entities.

`beneficialSuppression` returns `Math.max(MIN_SUPPRESSION, Math.round((1 - strongest) * 1000) / 1000)`; with efficacy 0.25 that is 0.75, above the 0.4 floor. The floor is a lower bound on the *remaining pressure multiplier* (equivalently a 60% ceiling on suppression), so it is correctly floored rather than capped, but it never binds for this entity because 0.25 <= 0.6. `fieldPestQuality` then applies `withBeneficials(q) = 1 - (1 - q) * 0.75` (agronomy.ts:491-492), improving quality on both the sprayed and unsprayed branches.

Provenance: the efficacy band is labelled provisional only in a source comment; no register row, source id, tolerance or observation flag exists (F7).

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

The stale read-only/scouting claim is refuted: beneficialSuppression reaches harvested quality through fieldPestSuppression, and one release yields factor 0.75 on the target crop. Documentation and provenance drift are Low findings only.
