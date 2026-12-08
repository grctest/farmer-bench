# Verification — agritourism-season-revenue farmer

## Fixed evidence setup

- Seed: 42 (shared brief; prompt example `--seed 1`). Current ruleset. Opening scenario "standard diversified farm". Horizon 365 days.
- **No dispatcher probe was run**; runtime behaviour marked **not re-probed**.

## Verified (source-verified)

- `hostAgritourism` season, insurance, capacity and record gates; revenue/standing/labour math (src/farmbench/engine/diversified-enterprises.ts:434-568).
- Offering catalogue and caps (src/farmbench/engine/diversified-enterprises.ts:33-74, 258-266).
- Tool wiring `offer_agritourism` and `get_enterprise_status` (src/farmbench/tools/registry/diversification.ts:149-187, 422-560).
- Insurance predicate (src/farmbench/engine/programs.ts:1102-1122).
- `ownerHourConflict` call sites vs. `hostAgritourism` (src/farmbench/engine/custom-job-market.ts:381; src/farmbench/tools/registry/finance.ts:2545).

## Not verified

- Exact cash/NAV/standing delta over a 365-day run (no probe).
- Whether any scheduler path independently reserves owner hours for agritourism (would need a full read of scheduler reserve logic).

## Queries used

- `hostAgritourism|nonCropCoverageForAgritourism|ownerHourConflict|diversificationToolEntries`
- `nonCropCoverageForAgritourism` in `programs.ts`

The environment's directory-wide grep returned incomplete results for some patterns; every "not called" claim was confirmed by reading the caller files directly.

## Evidence-class summary

- source-verified: all material claims.
- runtime-probed: none.
- source-derived arithmetic: revenue = pricePerHead × heads × standingFactor.

## Enhancement pass

Re-verified against current source on the same fixed setup (seed 42, current ruleset, "standard diversified farm", 365 days). No runtime probe was run (not authorized; runtime not re-probed).

- **Re-verified:** `hostAgritourism` gates and postings (`diversified-enterprises.ts:434-568`); `nonCropCoverageForAgritourism` ignores `sumInsuredCents`/asset (`programs.ts:1102-1122`, record fields at `non-crop-insurance.ts:404-406`); `ownerHourConflict` is defined in `ancillary-income.ts:87` and called only from `custom-job-market.ts:381` and `tools/registry/finance.ts:2545`; `get_enterprise_status` still publishes only `offerings` (`diversification.ts:555`); cash-vs-labour check precedes revenue (`diversified-enterprises.ts:508-510`).
- **New:** the 40-event cap is lifetime because events are append-only (`diversified-enterprises.ts:258, 497-499, 564`; invariant `invariants-extra.ts:248`); `standingFactor` can only reach 0.9..1.0 because neighbour standing is bounded 0..100 (`diversified-enterprises.ts:500-504`; `invariants-community.ts:43-45`).
- **Could not verify:** exact cash/NAV/standing delta over a 365-day run (no probe); whether a scheduler path independently reserves owner hours (no full read of scheduler reserve logic).
- **Queries used:** `ownerHourConflict`, `MAX_AGRITOURISM_EVENTS|events.*slice|events.filter`, `hostAgritourism|nonCropCoverageForAgritourism`, `adjustNeighbourStanding|neighbour.*standing|standing.*100`; direct reads of `diversified-enterprises.ts`, `programs.ts`, `non-crop-insurance.ts`, `diversification.ts`, `ancillary-income.ts`, `custom-job-market.ts`, `invariants-extra.ts`, `invariants-community.ts`, `finance/obligations-night.ts`.
- **Evidence classes:** source-verified for every disposition; runtime-probed none; historical none.
