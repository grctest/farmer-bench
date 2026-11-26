# Stage 6 — Lifecycle timing: none by design

The guardian dog is bought as a working adult with no growth curve, no breeding window and no product lifecycle; the absence is deliberate and enforced — breeding attempts return a specific validation code rather than creating gestation state.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | No breeding/gestation/litter/weaning/growth action is advertised for `guardian_dog`. | [S] |
| Reachable | A caller can attempt `manage_livestock action=breed` on a dog herd and receive a rejection. | [S] |
| Executed | `breedLivestock` guards on `breedingSpeciesForHerd` — returns `null` for dogs ⇒ `VALIDATION_ERROR`. | [S] |
| Effective | No state created; no gestation/litter record possible. | [S] |
| Observable + recoverable | Rejection includes `herdId`, `speciesId`, reason; non-destructive. | [S] |
| Settled + durable | No ledger posting on rejection. | [S] |
| Repeatable + economical | Repeat rejection stable; no hidden state. | [S] |

## Full trace

- **Public tool / action + exact schema.** `manage_livestock action=breed` via generated schema (`action`, `herdId`, optional `gestationDays`, `breedingSpecies`).
- **Registration / availability predicate.** Breeding tools gated on livestock domain.
- **Handler.** `breedLivestock` at `registry-livestock-husbandry.ts:213-233`; `expected === null` branch returns `VALIDATION_ERROR`.
- **Engine mutation.** None for dogs: `BREEDING_WINDOWS` (`livestock-breeding.ts:36`) has no guardian_dog; `advanceGestation` (`:253`) only acts on herds with `breeding.species`; `buyLivestock` sets `bred=false`, `breedingDays=0` and never sets a breeding seam for dogs (`registry-livestock-sales.ts:1220-1221,1318-1326`).
- **Scheduler / Night caller.** `advanceGestation` night pass skips herds without a breeding seam.
- **Persisted state + invariants.** `SPECIES_GROWTH_CURVES` (`livestock-growth.ts:37`) has no dog; all consumers use optional access with defaults, so no crash and no minted growth.
- **Observation / alert.** No dog growth/opportunity notices.
- **Ledger / NAV settlement.** None.
- **Exact source symbols.** `registry-livestock-husbandry.ts:213-233`; `registry-livestock-sales.ts:1057-1072,1220-1221`; `livestock-breeding.ts:36,253,316`; `livestock-growth.ts:37`.
- **Evidence class.** [S]. Runtime not re-probed.

## Findings

None. This stage is a deliberate, enforced absence and passes all applicable gates. Documented as intent per §3 stage 6.
