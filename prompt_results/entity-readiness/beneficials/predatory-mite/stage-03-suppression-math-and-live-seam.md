# Stage 3 — Suppression math and the live seam / Record and practice duties: Fully functional (live math); provenance not observable

Scope: single entity audit of `predatory_mite`. `predatory_mite` — Predatory mites, efficacy 0.25, costCentsPerAcre 2000, persistenceDays 28, targets `gray_leaf_spot` (beneficials.ts:49-56) Persona/setup: Fixed seed `seed-1` (auditor-chosen, recorded only; no dispatcher probe was run), ruleset `standard`, opening scenario = shipped opening state (40-acre `home_place_40` start lease, catalog loaded via the real bundle), horizon = 365 days (yearIndex 0, days 1-365). Every material claim below is labelled by evidence class.

## Evidence matrix

| Claim | Evidence (file:symbol / line) | Evidence class | Gate | Status |
|---|---|---|---|---|
| beneficialSuppression defined in beneficials.ts | beneficials.ts:345-368 | source-verified | Executed | PASS |
| cropRelevantBeneficialSuppression reaches settlement | beneficials.ts:320-342 -> agronomy.ts:441-453 -> 1166-1170 | source-verified | Effective | PASS |
| beneficialFieldFactor reaches fieldPestQuality | scout path field-work.ts:412-429 only; NOT settlement | source-verified | Effective | PARTIAL — BEN-05 |
| MIN_SUPPRESSION floor Math.max | beneficials.ts:367 (and 287) with floor 0.4 | source-verified | Executed | PASS |
| Efficacy band provenance visible | beneficialProvenanceId has no callers | source-verified | Observable | FAIL — BEN-07 |

## Complete trace

- **Public tool / action & schema:** `release_beneficials` (action `release_beneficials`, domain `field_work`, phase `M/A/E`); closed schema with required alternatives `fieldId|field_id`, `beneficialId|beneficial_id` (field-work.ts:1205-1213; registry.ts:339-342). No `lotId` alias.
- **Registration & availability predicate:** One registry entry in `field-work.ts`; `providerVisibleTools` (registry.ts:736-738) includes it (no placeholder); `availableToolsForState` (714-733) filters phase/domain/prerequisites only.
- **Handler:** field-work.ts:1214-1255 — validates id via `isBeneficialId`, calls `releaseBeneficials(state, fieldId, beneficialId, state.clock)` with no options, returns cost + suppression or the domain code.
- **Engine mutation:** beneficials.ts:119-206 — crop gate 133-136, active cap 137-143, lot 144-156, per-acre cost 157-163, dated release 167-173 (`predatory_mite` persistence 28 days), ledger 174-186, state write 188-204.
- **Scheduler / Night caller:** No beneficial-specific system in `CANONICAL_SYSTEM_ORDER` (tick.ts:26-43); release is synchronous at the handler. Harvest settlement consumes suppression via agronomy.ts:1141-1183.
- **Persisted state & invariants:** `FieldState.beneficials` (field-state.ts:221, 287-293); `invariants-extra.ts:404-420` enforces active cap <= 6 and globally unique ids. `runTick` (tick.ts:80-106) does not prune releases.
- **Observation / alert:** `activeBeneficialReleaseView` (beneficials.ts:235-264) via `fieldDecisionProjection` (observe-alerts.ts:2073) into `buildObservation` (observe.ts:2473); opportunity at profit-opportunities.ts:115-117. `scout_field` itself omits releases.
- **Ledger / NAV settlement:** Costs post as debit `crop_protection` / credit `cash` (beneficials.ts:174-186); cash recomputed from ledger (200-203). Yield/quality effect flows through `fieldPestQuality` into harvest settlement (agronomy.ts:587-588, 1141-1183).
- **Exact source symbols:** beneficials.ts#BENEFICIAL_PROFILES, #MAX_BENEFICIAL_RELEASES_PER_FIELD, #MIN_SUPPRESSION (private), #releaseBeneficials, #beneficialSuppression, #cropRelevantBeneficialSuppression, #beneficialFieldFactor, #activeBeneficialReleaseView, #beneficialProvenanceId; agronomy.ts#fieldPestSuppression, #fieldPestQuality; field-work.ts#release_beneficials, #scout_field; tick.ts#runTick; observe.ts#buildObservation; invariants-extra.ts beneficial-release block.
- **Evidence class:** All rows source-verified by direct read; no runtime probe was executed.

## Findings implicated at this stage

BEN-05, BEN-07. Full severity, exact-symbol fixes and regression scenarios are in `findings-and-fixes.md`.

## Verdict

**Fully functional (live math); provenance not observable**. **source-verified** = direct read of current `src/` or `lat.md/`; **committed-artifact** = shipped catalog/design doc read as dated evidence; **runtime-probed** = NOT claimed anywhere in this pack (no dispatcher, `bun test`, provider, or full check chain was run); **historical** = prior audit/report only, used at most for finding-ID continuity. No dispatcher path was executed for this stage; source-derived mechanics are reported as such and no runtime success is claimed.
