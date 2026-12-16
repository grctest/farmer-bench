# Consequence audit - beef cow-calf (`beef_cow_calf`)

Source-first refresh of the beef cow-calf consequence chain: feed/water/shelter/health
omission -> condition and health loss -> dystocia/colostrum failure -> cow-to-calf and
herd-wide spread -> cull downgrade, butcher refusal, disposal and year-boundary carry-over.

## Scope

- Enterprise: catalog species `beef_cow_calf` only (`src/farmbench/catalog/data/animals/animals.json`:
  6-40 head, `pasture + hay barn`, 12 kg feed / 50 L water per head per day,
  products `beef-calf`, `cull-cow`, `manure`).
- Shared systems are followed only as coupling paths: reserves, disease, health,
  sale gate, processing, movement, disposal, observation, ledger, NAV.
- Out of scope: crops, general finance and weather as independent audits.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (default); repeats `2`/`3` specified, not executed |
| Ruleset | `standard` (prompt default). Source note: `src/farmbench/engine/run-config.ts#resolveRunConfig` resolves `realism_v1` and `#resolveLivestockDetail` resolves `individual` when no override is supplied |
| Opening scenario | canonical opening; `src/farmbench/engine/scenario.ts#LIVESTOCK` seeds only layer `H-001`, so a beef herd must be bought through `buy_livestock` and its generated `herd.id` read from state |
| Observability / detail | `full` / `herd` (mammals get a full per-head table under `individual` - `src/farmbench/engine/livestock-cohorts.ts#FULL_INDIVIDUAL_TABLE_CAP`) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for carry-over claims |

No runtime probe was authorized: every behavioural claim below is source-derived, not observed
on a live seed.

## Evidence classes

- **source-verified** - read directly in `src/farmbench/**` at the cited symbol.
- **committed-artifact** - catalog JSON, lat.md design text, README/CHANGELOG.
- **runtime-probed** - none in this audit.
- **historical** - prior `prompt_results/` audits, used only as leads.

`src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` is advisory and is never
credited with a death or a sale; `settleMortality` in
`src/farmbench/engine/livestock-tick-helpers.ts` is the only live mortality settlement.

## Overall verdict

**Partially functional.** Technical support: **partial**. Economic support: **partial**.

The core chain is real and settles through the live tick: reserve shortfall ->
`conditionDrift`/`dailyMortality` -> integer head loss and mortality debt in
`settleMortality` -> book-value write-off -> disposal clock -> sale gate. Dystocia,
colostrum, disease spread, movement and refusal gates are reachable from public tools.
The gaps are in classification and upkeep accounting, not in the basic chain:

1. The beef cull class (`src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`,
   generic fallback branch) ignores disease, low health and lameness.
2. The per-head manure handling wage is posted for swine only
   (`src/farmbench/engine/livestock-tick.ts` Night block) although the constant is generic.
3. Pen cleaning is a care reason only for feedlot (`src/farmbench/engine/care.ts#penCleaningDueDays`).
4. Disposal "compounding" is one-shot per death movement, not nightly escalation
   (`src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`).
5. Colostrum counters reset only at the next birth, not at year rollover
   (`src/farmbench/engine/livestock-nutrition.ts#resetColostrumForYear`).

## Coverage caveats

- No runtime evidence: gate 10 is source-only.
- No prior beef audit exists in this checkout, so `Resolved since prior audit` records none.
- Fire for animals is the shared herd-incident seam
  (`src/farmbench/engine/species-husbandry.ts#seedHerdIncidentsFromEvents`); there is no
  beef-specific fire mechanic beyond it (recorded as a coverage note, not invented).
