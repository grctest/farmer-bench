# Stage 5 — Control installation

**Verdict: Partial.** The correct crow control (`bird_netting`) is priced, capped, expiring, habituating and genuinely suppresses crow in the same damage math. The enforcement path has a hidden-pressure fallback and an ignored advertised alias.

## Evidence matrix

| Material claim | Evidence class | Source symbol | Gate result |
|---|---|---|---|
| `WILDLIFE_CONTROLS.bird_netting` targets crow+goose, 3,400¢/ac, efficacy 0.70, 120-day persistence, 0.0005 habituation/day | source-verified | `wildlife.ts#WILDLIFE_CONTROLS` lines 104–112 | Pass |
| Published cost is charged | source-verified | `installWildlifeControl` lines 684–687 (`round(acres × costPerAcre)`), ledger lines 715–727, cash recomputed from `accountBalanceCents(ledger,'cash')` lines 743–746 | Pass |
| Four-control cap enforced | source-verified | lines 675–683; only active controls (`controlEfficacy > 0`) count | Pass |
| Habituation and duration enforced | source-verified | `wildlife.ts#controlEfficacy` lines 272–291 (`elapsed > persistenceDays → 0`; decay by `habituationPerDay`, rounded 3 dp) | Pass |
| Control genuinely suppresses crow in the same damage math | source-verified | `wildlifeDamageRemainingForSpecies` lines 410–429 (target ids include `crow`); consumed at `wildlifeFieldFactor` line 524 and at sunflower harvest lines 1241/1457 | Pass |
| Duplicate active install refused | source-verified | `installWildlifeControl` lines 675–680 → `DUPLICATE_CONTROL` | Pass |
| Duplicate ids unique | source-verified | `uniquePrefixedId('WC', taken)` lines 706–714 | Pass |
| Payback enforced by default, `advisoryOnly` override | source-verified | tool lines 154–163 (`requireEconomicPayback: input['advisoryOnly'] !== true`); engine lines 703–705; `lat.md` notes confirm this resolves WLD-*-09/05 | Pass |
| Stale sighting fallback to hidden pressure | source-verified | engine lines 691–695: `freshWildlifeObservation(...)?.values ?? (field.wildlife === undefined ? undefined : wildlifePressure(options.seed ?? 'farmbench', clock, field))` | **Defect CRW-01** |
| `enforcePayback` alias ignored | source-verified | declared `input-schema-fallbacks.ts` lines 112–117, normalized `registry-types.ts` lines 233–236/270–272, but handler reads only `advisoryOnly` (tool line 160) | **Defect CRW-05** |

## Complete trace

- **Public tool/action:** `install_wildlife_control`, field_work, M/A/E, action `install_wildlife_control`.
- **Exact schema:** `schemaWithExtraArgs('install_wildlife_control','field_work',{advisoryOnly:{type:'boolean'}})`; generated keys include `fieldId`/`field_id`, `controlId`/`control_id` and the shared `enforcePayback`/`advisoryOnly` vocabulary. No required-alternative groups, so a missing id is a handler-level `UNKNOWN_FIELD`/`UNKNOWN_PRODUCT`.
- **Registration and availability predicate:** single registration (registry.ts line 155); provider-visible; no `available`/`prerequisite` gate.
- **Handler:** tool lines 147–177 validate the control id, then call engine `installWildlifeControl` with `requireEconomicPayback = advisoryOnly !== true` and `seed = context.seed ?? 'farmbench'`.
- **Engine mutation:** posts a two-line balanced ledger (`crop_protection` debit, `cash` credit), appends a `WildlifeControlRecord` with a `WC-*` unique id to `field.wildlife.controls`, recomputes cash from the ledger.
- **Scheduler/Night caller:** none — this is a direct synchronous purchase, not a work order. No scheduler binding is required (the control is not a field operation).
- **Persisted state and invariants:** `WildlifeControlRecord` (`state/field-state.ts` lines 340–346); four-active cap; id uniqueness from `uniquePrefixedId`; no wildlife invariant in `state/invariants.ts` (no matches).
- **Observation/alert:** result data carries `targets`, `economicThreshold`, `preventableLossCents(PerAcre)`, `netBenefitCents(PerAcre)`, `economicPayback`, `economicPaybackAdvisoryOnly` and `controlCatalogue` (engine lines 748–763; tool lines 164–176).
- **Ledger/NAV settlement:** cash debited once; `crop_protection` expense posted; no receivable; NAV sees the lower cash and no separate wildlife asset (scoring.ts has no wildlife key).
- **Exact source symbol:** `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS`, `#installWildlifeControl`, `#controlEfficacy`, `#wildlifeDamageRemainingForSpecies`; `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` (install entry).

## Findings

- **CRW-01 (High)** — hidden pressure can authorise the purchase after a sighting goes stale. **CRW-05 (Low)** — `enforcePayback` alias is advertised but ignored. **CRW-07 (Low)** — cap-based payback threshold. See `findings-and-fixes.md`.
