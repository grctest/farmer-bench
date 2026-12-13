# Stage 3 - Active-domain trigger

## Contract

`lat.md/state-model.md#Active domains`: a domain becomes active when its state
seam is present; `lat.md/tools.md#Observations`: newly active domains rotate
into the opportunity view.

## What works (source-verified)

- `engine/active-domains.ts#activeDomains` (lines 11-35) derives
  farm/livestock/apiary/bees/machinery/storage/manure/aquaculture from state.
- `opportunityRelevance` (`profit-opportunities.ts:748-960`) reads state seams
  directly, including several that `activeDomains` also tracks (herds at 753,
  apiary at 753, ponds at 756-758), so a domain activation that changes those
  seams does change relevance.
- Relevance rises on activation in concrete cases: `value_added_batch` 0 -> 30
  when lines exist (782-783), `greenhouse` 0 -> 30 when a greenhouse/protected
  field exists (813-820), `forage` 0 -> 27 with a forage stand (801-808),
  `land_enterprise` 0 -> 25 with an enrollment (791-795).

## What is broken or missing

- **O-03 (Low):** the opportunity pipeline never consults `activeDomains` -
  a content search of `profit-opportunities.ts` finds no import or use of
  `activeDomains`/`hasDomain`. Rotation is a relevance proxy, not the
  documented domain mechanism. Domains that `activeDomains` does not know
  (coop, infoNetwork, market, insurance, water, ...) can still raise relevance
  (e.g. `coopActive` at 759-762 is computed from seams, not from `domains`),
  which is good for the agent but means `domains` is not the trigger.
- A newly active domain whose relevance peaks below the eight highest levers
  never appears; nothing in source proves otherwise (O-01).

## Evidence

| Claim | Source |
| --- | --- |
| Domain derivation | `active-domains.ts:11-35` |
| Relevance reads seams | `profit-opportunities.ts:748-960` |
| No `activeDomains` use | content search of `profit-opportunities.ts` |
| Activation raises relevance | `profit-opportunities.ts:782-820` |

Whether a newly active domain wins a slot in a seeded pivot season: **not
re-probed**.
