# Consequence audit — grain storage and drying

Static, source-first audit for `prompts/consequences/equipment/06-grain-storage-and-drying.md`. Re-derived from the current tree on 2026-12-28.

## Overall verdict

**Partially functional (technical)** — the implemented storage, drying, infrastructure-failure, explosion/combustion, entry-binding and co-storage mechanisms are largely source-wired to public tools and the Night scheduler, but three prompt-critical consequences are not live or not idempotent: the dryer-service derate/repair helpers have no public caller, pest contamination is only enforced on `haul_load` (not direct/Night/collateral outlets), and the same-day bin-entry dust/fire loss has no once-per-day guard. The economic result is **not verifiable** because no fixed-seed dispatcher probe was authorized or executed.

- **Technical support:** partially functional (gates 1–6 and 9–10 strong; gates 7 and 8 partial).
- **Economic result:** not verified (no runtime probe; no claimed NAV delta).

## Run identity

| Field | Recorded value |
|---|---|
| Seed | `1` (analysis identity; seeds `2` and `3` recorded as required repeats, not executed) |
| Ruleset | `standard` (`configId: 'standard'`; `resolveRunConfig` publishes `realism_v1` for zoned runs) |
| Opening scenario | Standard 365-day farm; 1,000 bu `grain_bin_hopper` (condition 70, resale 800,000¢), `grain_bin` and `silo` infrastructure assets, no grain lot at opening |
| Observability / detail | `full` / livestock `herd` (prompt default) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | `365` days (730 days reserved for carryover/year-boundary claims) |
| Runtime probe | **none** (not authorized; not run) |

## Opening storage baseline (source-derived)

- `grain_bin_hopper`: `StructureState` id `grain_bin_hopper`, capacity 1,000 bu, condition 70, opening resale 800,000¢, linked `infrastructureAssetId: 'grain_bin'`. The canonical condition write derives a full-condition basis of 1,142,857¢ and stamps `resaleValueCents: 800,000`, so NAV and `sell_structure` see the same 800,000¢ basis.
- `grain_bin` infrastructure asset: kind `grain_bin`, due day 160, condition 70, repair cost 71,250¢ (15% of the 475,000¢ 1,000-bu registration anchor).
- `silo` infrastructure asset: kind `silo`, due day 210, condition 70, repair cost 71,250¢.
- Opening inventory contains no grain lot (`L-001` diesel, `L-002` layer ration, `L-003` straw bedding, `L-004` spare parts). Root-store ids are dynamic; none exist at opening.
- No grain dryer exists in the 36-id equipment catalog and no `state.dryer` is created by `buildStartingState`. Drying authority is `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR = 500` and `MAX_DRYER_BUSHELS_PER_CALL = 5000`.
- Opening NAV is `computeNav(buildStartingState(...)).total`; the storage carrying components are 800,000¢ (`grain_bin_hopper` net of its condition write-down) + 332,500¢ (`silo`; the `grain_bin` asset is linked to the hopper and excluded from the unlinked NAV bucket to avoid double counting) = **1,132,500¢** of book storage NAV. This is a source derivation, not a runtime readout.

## Evidence classes

- **source-verified:** every claim in this report unless explicitly marked otherwise; verified against current `src/`, catalogs and `lat.md/`.
- **committed-artifact:** none relied on (no committed probe logs or hashes in this folder).
- **runtime-probed:** none. No dispatcher invocation, harness run, test, lint, typecheck, `lat check`, full check or provider call was executed.
- **historical:** prior stub findings `F-01` and `F-02` only, re-assessed in [findings-and-fixes.md](findings-and-fixes.md).

## Key outcome

- **Pass / strong:** opening failure burden, wet-holding clock, Night shrink, heating loss, mycotoxin sample grade, bin prep/bait economics, co-storage contagion, structural failure spoilage, storm/flood write-down, explosion and combustion paths, dryer capacity cap, binary moisture refusals, buyer grade cap, structure sale/collateral NAV, ledger posting and year-boundary persistence.
- **Partial / gaps:** dryer service and derate helpers are dead at the public boundary; pest contamination is not a universal outlet gate; repeated bin entry and repeat cleanup are not once-per-day idempotent; one unused dockage helper and a unit-mismatched provisional dryer fuel constant remain; linked bin/silo asset failure write-downs are visible only in a NAV sub-bucket.

## Coverage caveats

- No `prior/` or `probes/` directories exist in this report folder; the previous report files were stub artifacts and are treated as historical only.
- Runtime behaviour, exact RNG draws and numeric NAV deltas are not re-probed. Bounds below are derived from source formulas and integer arithmetic, not observed state.
- There is no storage-specific aeration winterisation tool; `get_winterisation_status` covers field irrigation water rights only.
- `binMixingDockageCents` has no live caller; bin-mixing is live through Night shrink and settlement grade regrading instead.
- `SILO_HEATING_EVENT_PROPOSAL` is an unwired proposal; no `silo_heating` event catalog row is claimed.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
