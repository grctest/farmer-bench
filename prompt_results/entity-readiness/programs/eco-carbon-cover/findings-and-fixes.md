# Findings and fixes — `eco-carbon-cover` (current source, re-run)

**source-verified** unless labeled. Seed 7, `standard`, default opening, 365-day horizon; runtime not re-probed.

## EC-01 — No one-enrollment-per-field/season dedupe [Medium]

- **Evidence**: `enroll_ecosystem_market_season` (`tools/registry/programs.ts:823-901`) generates a fresh `ECO-<year>-<day>-<records.length+1>` id when `recordId` is absent and appends the record unconditionally (`:888-893`). `enroll_ecosystem_market` (`advanced-systems.ts:1582-1662`) does the same. `ecosystemEnrollmentRecordForSeason` (`ecosystem-markets.ts:287-294`) contains no duplicate check.
- **Impact**: a second call for the same field and season succeeds, charges a second 350¢/acre registry fee and creates two credit-bearing records for the same acres.
- **Exact fix**: in both enrollment handlers, reject when `state.ecosystemMarkets.records` already has a non-cancelled record with the same `programId`, `fieldId` and `startedYearIndex`; return `ALREADY_ENROLLED` with the existing `recordId` as the enabling read.
- **Positive regression**: first enrollment for field/year returns `OK`; the second returns `ALREADY_ENROLLED` with no ledger or record change.
- **Negative regression**: a different field or a different crop year for the same field still enrolls.

## EC-02 — No cross-program acre-year stacking gate [Medium]

- **Evidence**: `programStackingConflict` (`engine/programs.ts:74-101`) only lists `eqip:crp`, `crp:eqip`, `arc:plc`, `plc:arc`, `crp:arc`, `arc:crp`, `crp:plc`, `plc:crp`; it is called by `apply_grant` and `enroll_crp` but never by an ecosystem enrollment or verification tool. `programStackingAllowed` (`:104-111`) is likewise absent from `advanced-systems.ts`/`programs.ts` ecosystem handlers.
- **Impact**: the same field-year can carry `eco-carbon-cover` plus `eco-water-quality` or `eco-biodiversity` credits, and the prompt's "one claim per acre-year" authority does not exist.
- **Exact fix**: add a `programStackingConflict` branch for ecosystem program ids keyed by `(fieldId, yearIndex)`, or add a dedicated `ecosystemStackingConflict(records, fieldId, yearIndex)` helper in `ecosystem-markets.ts` and call it from both enrollment handlers.
- **Positive regression**: a carbon enrollment on a field blocks a later water/biodiversity enrollment for that year with `PROGRAM_CONFLICT`.
- **Negative regression**: the same programs on different fields, or the same field in a different year, remain allowed.

## EC-03 — Short-term term keeps catalog 10-year permanence [Medium]

- **Evidence**: `ecosystemShortTermProgram` (`ecosystem-markets.ts:54-61`) overrides only `contract_years` to 1 and leaves `permanence_years: 10` from the catalog. `ecosystemEnrollmentRecordForSeason` (`:287-294`) stores `permanenceYears: input.program.permanence_years` (`:169`). `ecosystemPermanenceClawback` (`:590-629`) returns `clawbackCents = paid × 2` when `yearsHeld < permanenceYears`.
- **Impact**: a record that legitimately settles at the 1-year contract end still faces a 2× permanence clawback if cancelled in the same season, so the advertised short-term contract and the permanence rule disagree.
- **Exact fix**: when deriving the short-term program, also set `permanence_years` to `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS`, or make `ecosystemPermanenceClawback` compare against `contractYears` when the record is a season contract.
- **Positive regression**: a season record cancelled after settlement in its contract year yields `reason: 'reversal'` (declared percentage) or no clawback, not `permanence_breach`.
- **Negative regression**: a full 5-year catalog record cancelled in year 1 still claws back 2× paid.

## Now-fixed / resolved

- `verifyEcosystemCreditsFromState` has a live caller (`advanced-systems.ts:1713`) and rejects hand-built evidence via `ecosystemEvidenceValid(..., state)` (`ecosystem-markets.ts:174-200,349-370`).
- Payment is catalog-derived (`advanced-systems.ts:1783-1786`, `ecosystem-markets.ts:567-575`); no caller price argument exists in the settle tool schema.
- `ecosystemPracticeEligible` rejects a wrong practice/crop inside `ecosystemEnrollmentRecord` (`ecosystem-markets.ts:137-141`), caught and returned as `VALIDATION_ERROR` by both enrollment tools.
- Auto-settlement at term end is wired (`compliance.ts:250`, `ecosystem-markets.ts:477-564`) with a `credits settled` note guard (`:495`).

## Non-findings / verified-correct boundaries

The verify tool accepts a caller `fieldId`, but `ecosystemEvidenceValid` requires the field to exist, `record.acres <= field.acres`, and every `loggedActions` entry to be backed by a machine-filed operations-log row on that field (`ecosystem-markets.ts:186-199`) — a forged label cannot self-attest evidence. `ecosystemCreditsNavCents` counts only verified, unsettled records net of the registry fee (`:390-409`), and `scoring.ts:154` includes the bucket.
