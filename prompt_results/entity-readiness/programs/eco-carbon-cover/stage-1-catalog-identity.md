# Stage 1 — Catalog identity

## Scope

The `eco-carbon-cover` terms load and `ecosystemPracticeEligible` accepts only
the covered practice, rejecting a caller label.

## Verdict

**Partially functional.** The program row loads, the practice and crop gates
fire inside the record constructor, and an ineligible practice is refused. The
crop identity, however, is a caller-supplied string that is never bound to the
field's persisted crop stand, so an agent can enroll a bare field under any
listed crop.

## Evidence matrix

| Check | Evidence | Anchor | Result |
|---|---|---|---|
| Program row loads with the published terms | `source-verified` | `src/farmbench/catalog/data/ecosystem-markets/programs.json`, `loadEcosystemMarketCatalog`, `parseEcosystemMarketCatalog` | Pass — id `eco-carbon-cover`, kind `carbon`, practice `cover_crop`, crops `corn`/`soybean`/`winter_wheat`, term 5, permanence 10, fee 350, price 1800, unit `tCO2e` |
| Catalog cross-references validate | `source-verified` | `src/farmbench/catalog/loader.ts#assertEcosystemMarketReferences` | Pass (called while building the bundle) |
| `ecosystemPracticeEligible` matches practice + eligible crop | `source-verified` | `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible` | Pass — requires `program.practice === practice` and `eligible_crop_ids.includes(cropId)` |
| Ineligible practice refused at enrollment | `source-verified` | `ecosystemEnrollmentRecord` → `throw RangeError`, caught by both handlers → `VALIDATION_ERROR` | Pass (both `enroll_ecosystem_market` and `enroll_ecosystem_market_season`) |
| Registry fee is catalog-derived, not caller-supplied | `source-verified` | `ecosystemRegistryFeeCents`, `ecosystemEnrollmentRecord` | Pass — `registry_fee_cents_per_acre × acres` |
| Rate / price are catalog-derived, not caller-supplied | `source-verified` | `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`, `ecosystemCreditPaymentCents` | Pass |
| `cropId` binds to the field's persisted crop state | `source-verified` | enrollment handlers read `stringArg(input, 'cropId')`; no `state.fields[...].cropStand` read | **Fail (EC-04)** — caller label |
| Program enumeration in the observation catalogue | `source-verified` | `src/farmbench/engine/observe-views.ts#ecosystemProgramCatalogue` | Pass for rows; **omits the 1-year season option (EC-08)** |

## Full trace

- **Exposed** — `get_ecosystem_markets` (order 117, phase `*`, read-only),
  `enroll_ecosystem_market` (123, `*`), `verify_ecosystem_credits` (124, `*`),
  `settle_ecosystem_credits` (125, `*`) in
  `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`;
  `enroll_ecosystem_market_season` (order 24.4) and `cancel_ecosystem_enrollment`
  (order 24.5) in `src/farmbench/tools/registry/programs.ts`. Exactly one
  definition per name (`rg` over `src/`); no `placeholder`, no `agentSafe:false`,
  no domain prerequisite. `TOOL_BY_NAME` would throw on a duplicate.
- **Reachable** — no `available` predicate or `prerequisite` on any ecosystem
  tool, so all six are admitted at the declared phases once
  `isAgentAdmitted` passes (`providerVisibleTools`/`availableToolsForState`).
- **Executed** — the practice/crop check lives in `ecosystemEnrollmentRecord`
  (called by both enrollment handlers), not in the handler envelope, so both
  paths enforce it. Nothing here mutates state on a failed check.
- **Effective** — the catalog rate (0.35 c/ac-yr) and price (1,800 c) feed
  `ecosystemCreditUnits` and `ecosystemCreditPaymentCents`, not the caller.
- **Observable** — `ecosystemProgramCatalogue` publishes `id`, `name`, `kind`,
  `practice`, `creditUnit`, `creditPriceCents`, `registryFeeCentsPerAcre`,
  `contractYears`, `creditRatePerAcreYear`, `eligibleCropIds` in the observation
  metadata. It does not publish the one-season alternative.
- **Settled and durable** — catalog terms are read from the run bundle
  (`ObservationOptions.catalog`) with the shipped file as fallback.
- **Repeatable** — no per-run state in this stage.

## What is missing

- `cropId` is trusted as a caller label; `ecosystemPracticeEligible` never
  reads `state.fields[...].cropStand`. An unplanted field can be enrolled as
  `corn` (EC-04).
- The observation catalogue advertises only `enroll_ecosystem_market`, not the
  one-season contract (EC-08).

## Next stage

Enrollment persists one record per field and season and charges the published
fee — see [stage-2-enrollment.md](stage-2-enrollment.md).
