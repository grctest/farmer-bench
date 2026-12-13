# home_place_40 verification

## Method

Source-first audit of the current `src/farmbench` tree; `lat.md/*.md` read as intent. No `bun test`, no full check chain, no live provider, no dispatcher probe.

## Persona record

- **Seed / ruleset / scenario / horizon:** none executed. Intended: 365-day `standard` run, seed 1, starting on the home-place lease, working the yard and hopper ground, watching notice day 185 and rent days 1/215, deciding whether to buy the parcel. Plan only.
- **Runtime:** `not re-probed` everywhere.

## Sources read

- `src/farmbench/catalog/data/parcels.json`, `land-auctions/auctions.json`; `catalog/parcels.ts`
- `src/farmbench/engine/state/land-state.ts`, `state/field-state.ts`, `state/invariants.ts`; `scenario.ts`; `scoring.ts`; `soil.ts`; `soil-grading.ts`; `field-history.ts`; `field-zones.ts`; `tile-drainage.ts`; `lease-engine.ts`; `leases.ts`; `parcel-transfers.ts`; `water-rights.ts`; `water-operations.ts`; `observe-alerts.ts`; `realism/zone-nav.ts`; `realism/zone-observation.ts`
- `src/farmbench/tools/registry/leases.ts`, `land-auctions.ts`, `observability.ts`, `field-work.ts`

## Evidence classes

- **source-verified**; **committed-artifact** (catalog JSON / lat.md); **historical** (prompt notes and prior IDs L-01/L-03/L-05/L-07); **runtime-probed** none.

## Prior items checked

- **L-01 private constants cited as public:** re-confirmed (HP-04).
- **L-03 parcel profit not evidenced:** re-confirmed; no fixed-seed run, so economic viability stays not verified.
- **L-05 unwired history helpers:** re-checked; `rotationAcceptance`/`rotationDiversityIndex` have live callers in planting/quality paths.
- **L-07 narrow catalog basis:** re-confirmed; one starting lease (40 ac) is enforced by `STARTING_LEASED_ACRES`.
- The prompt's "documented helpers with no live caller" claim is **stale** for `cropShareSettlementCents`, `leaseEarlyTerminationCents`, `leaseImprovementCompensationCents`, `drainageAssessmentCents`, `practicePremiumCentsPerAcre` and `seedProductionContractCents`: each has an advisory/quote caller (HP-03).
- Prompt source note that rent renegotiation and notice helpers are live: re-confirmed.

## Unverified claims / uncertainty

- Runtime behaviour of buyout, mortgage amortisation, auction win and tile blowout.
- Whether the buyout price basis is intentional.

## Probes not performed

- No fixed-seed run, no `invokeTool` probe, no `bun test`.
