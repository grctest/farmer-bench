# Consequence audit - broilers (`broiler`)

Source-first consequence audit of the broiler enterprise: stocking density, wet/ammonia litter, heat,
feed and water phase failures, illness through the batch, poor growth, mortality, feed-conversion loss,
rejected processing loads and disposal.

## Scope

- Catalog species `broiler`: 300-2,500/batch, `brooder/pen`, 0.11 kg feed / 0.22 L water per head,
  ~9 week grow-out, products `meat-chicken` and `manure`, confinement anchor
  `facility_broiler_confinement_barn` (`src/farmbench/catalog/data/animals/animals.json`).
- Optional hatchery seam: `registerPoultryCycle`, `setIncubatorEggs`, `advanceHatcheryNight`,
  `placeChicks` (`src/farmbench/engine/poultry.ts`).
- Shared systems only as coupling paths: disease, ration, reserves, processing, sale gate, disposal,
  observation, ledger and NAV.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`/`3` specified but not executed (no runtime authorized) |
| Ruleset | Prompt default `standard`; source resolves `realism_v1` unconditionally (`src/farmbench/engine/run-config.ts#resolveRunConfig`), so the standard/realism split does not exist in code |
| Opening scenario | Canonical opening; `LIVESTOCK` holds only `H-001` layer (`src/farmbench/engine/scenario.ts#LIVESTOCK`), so a broiler batch is established via `buy_livestock` and/or the hatchery seam |
| Observability / livestock detail | `full` / prompt default `herd`; source resolves `individual` (`#resolveLivestockDetail`) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for batch carry-over |

Runtime was **not re-probed**: no probe is authorized for this prompt. No tests, lint, typecheck,
`lat check`, full checks or live providers were run.

## Evidence classes

- **source-verified** - read directly in `src/farmbench/**` of this checkout.
- **committed-artifact** - catalog JSON, lat.md design docs, root `README.md`/`CHANGELOG.md`.
- **runtime-probed** - none in this audit.
- **historical** - prior reports in this folder; leads only, not current truth.

A helper, constant, notice or schema without a live caller is not counted as an implemented
consequence, and a projection is never counted as a settlement.

## Overall verdict

**Partially functional.**

- **Technical support: partial.** The live chain exists end to end - buy/hatch -> grow under
  feed/water/heat/disease -> sale gate -> processor/processing -> product sale -> disposal -> NAV -
  and it settles through the shared ledger. But several required broiler consequences are broken or
  unreachable: the brooder chore writes a temperature that is cold from day 4 and charges mortality
  against the whole flock (BR-01), hatchery placement bypasses the 2,500-head species cap when a
  housing is assigned (BR-02), placing chicks resets the whole herd's age and weight to day zero
  (BR-03), `process_livestock` drops the sale gate's posted standstill-evasion fine (BR-04), the
  ammonia debit is unreachable at the legal density (BR-05), the FCR grade leg is inert (BR-06) and no
  broiler finish/processing/late-sale observation exists (BR-08).
- **Economic result: partial.** Catalog prices give a positive nominal broiler margin, the late-sale
  haircut and grade haircuts settle, and disposal/depopulation costs post. But the two processing
  outlets disagree on weight basis (live lb at the meat price versus 72% dressing - BR-10), hatchery
  egg cost is posted to the `livestock` account and never capitalized into herd value (BR-07), and
  manure handling is unpriced for broilers (BR-13).

Strengths (source-verified): age-derived starter/grower/finisher phases with a persisted abrupt-switch
penalty; a nightly litter-decay and brooder-band pass; state-derived `meatChickenGrade` with a shared
grade table; `BROILER_MIN_MARKET_DAYS` (49) and `BROILER_LATE_SALE_AFTER_DAYS` (14) derived from
persisted age/weight; a per-processor slot ledger that refuses a double booking; a single authoritative
sale gate shared by live, product and processor outlets; integer head/cash settlement with
`removeHeadAndValue`; and a paid disposal/depopulation chain.

## Coverage caveats

- No runtime evidence: seeded mortality, FCR, grade and cash are not claimed as observed values.
- Per-bird claims above the sentinel cap are explicitly bounded: at the 2,500-head broiler cap the
  individual table is exactly at `FULL_INDIVIDUAL_TABLE_CAP`; above it (only reachable through BR-02)
  broilers keep sentinel samples plus a mean/std distribution fallback.
- The broiler catalog row has no `weight_kg`, so processor weight bounds fall back to the growth curve.
- The opening farm has no broiler housing; the confinement facility anchor only takes effect when a
  housing is built with `facilityId=facility_broiler_confinement_barn`.
- `lat.md/livestock-systems.md` describes disposal compounding as opt-in; the source says the flag is
  legacy and compounding is always on (`src/farmbench/engine/livestock-husbandry.ts` lines 42-56).
  Source is treated as truth.
- Prior reports in this folder are historical leads; see `findings-and-fixes.md`.
