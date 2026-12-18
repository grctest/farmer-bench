# Gate 10 - Repeatable and economical

**Verdict: Not verifiable** for the runtime half (no probe was authorized). Source-side
repeatability is plausible, and the economics are assessed below.

## Trace tuple

- **Tool/schema**: `buy_livestock`, `perform_species_chore`, `manage_predation`,
  `manage_livestock`, `send_to_processing`.
- **Availability**: `M/A/E`; livestock domain active.
- **Handler**: as in gates 1-2.
- **Engine**: `species-husbandry.ts#guardianWalkReduction`, `#advanceSpeciesChoresNight`;
  `predation.ts#predationRisk`, `#advancePredationNight`.
- **Scheduler/Night caller**: `labor-system.ts#runNightDomainPasses`.
- **Persisted state**: herd, yard, stamps, assignment, events, ledger.
- **Observation/alert**: gate 6.
- **Recovery action**: gate 7.
- **Buyer/disposal gate**: gate 8.
- **Ledger/NAV**: gate 9.
- **Evidence class**: source-verified constants; economics **derived** from them, not
  runtime-probed.

## Repeatability (source-side only)

- Herds are not season-reset: the same `HerdState` carries into year 2, with absolute-ordinal
  stamps (`yearIndex*365+day`). A second working-dog cycle is reachable by buying after a sale
  or over the cap after a death.
- The herd id allocator uses a persisted high-water mark, so ids are not reused after removal.
- The predation event cap (24, never pruned) can permanently stop all draws, which is a silent
  state change in a long run (`GD-EVENT-CAP-IMMUNITY`).
- The assignment list is append-only with a 4-entry cap, so after four dog lifetimes a protected
  herd cannot be guarded again (`GD-NO-UNASSIGN`).
- No source path throws for a dog herd in a 730-day run that this audit could find; whether the
  harness reaches a terminal state without faults is **not verified** without a run.

## Economics (derived from published constants)

Capital and support for one dog:

| Item | Source constant | One year |
|---|---|---|
| Purchase | 40,000 c/head + 45 c starter feed | 40,000 c |
| Walk | 800 c per 7-day chore | 41,600 c if walked weekly |
| Feed | 0.5 kg/head/day at the actual inventory value | 182.5 kg |
| Water care for deterrence | water care must be <= 2 days old; free `water` action if a source exists, else 400 c `water_yard` per 2 days | 0 c or up to 36,500 c |
| Yard repair | 12,000 c when siting breaks | as needed |
| Optional protection | controls 8,000-35,000 c; hygiene 1,200 c | as needed |

Protection: at most 0.55 per dog, multiplicative, and a dog protects **one** herd
(`assignGuardian` exclusivity). Expected avoided kills per year is
`0.55 x sum over nights(nightly risk x carcass x attractant x hygiene)`; at the published 2%/night
band that is about 4 head/year, so the support cost alone breaks even only if a saved head is
worth roughly `support / avoidedKills` (about 12,000 c/head at 47,000 c support and 4 kills) -
before the 40,000 c capital. That is a high bar for sheep or swine; it can clear for high-value
cattle. These are derived comparisons, not catalog herd values.

Comparisons:

- `PREDATOR_CONTROLS.electric_fence` is 35,000 c for 0.65 efficacy, one-time, with no weekly
  chore. It strictly dominates a single dog on capital and efficacy, and decays to a 0.3 floor
  after 730 days.
- A dog stacks with controls (multiplicative), never replaces them, and its efficacy does not
  floor at 0.3 - it goes to 0 at 30 stale days.
- There is **no revenue**: dog products are empty, welfare does not price any dog product, and
  the live-sale/cull outlets settle at 0 c/head. The only salvage that returns book value is the
  auction or processing outlet.
- The dog must be registered into the predation seam (and therefore exposed to predators) to be
  walked and assigned, adding its own loss risk.

Conclusion: support cost is real and separate from the protection benefit, but the guardian dog
is not competitive with the cheaper control menu as a pure risk-reduction purchase, and no
committed artifact demonstrates a positive return.

## Evidence

Source-verified: `animals.json` guardian row; `predation.ts#PREDATOR_CONTROLS` lines 87-112,
`#PREDATOR_PROFILES` lines 44-77; `species-husbandry.ts#SPECIES_CHORES` lines 176-240,
`#guardianWalkReduction` lines 602-643; `livestock-breeding.ts#DEFAULT_CULL_PRICE_CENTS_PER_KG`
lines 128-137. Derived: the cost and break-even arithmetic above.
