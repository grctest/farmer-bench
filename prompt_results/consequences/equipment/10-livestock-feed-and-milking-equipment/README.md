# Consequence audit - livestock feed and milking equipment

Source-first audit of the consequences of neglected, delayed, misconfigured, contaminated, broken or unsafely operated TMR mixing, milking-parlor and bulk-milk-tank assets. Current source and catalog are the authority; prior reports in this folder were treated as historical leads only and were not re-asserted without re-verification.

## Scope

- `tmr_mixer` - specialist T1, tractor mount, 75 hp required, 5 L/h, 7-day lead, 3,500,000c new / 1,800,000c used / 78,000c monthly lease.
- `milking_parlor` - specialist T1, self-propelled, 6 stalls, 28-day lead, 9,000,000c / 4,500,000c / 200,000c.
- `bulk_tank` - specialist T1, self-propelled, 2,000 L, 14-day lead, 2,200,000c / 1,100,000c / 50,000c.

All three are absent from `starting_fleet` (equipment.json, 10 fleet rows). The opening herd `H-001` is a layer flock (scenario.ts#buildStartingState). A dairy herd is established through `buy_livestock` (dairy_cow, 6-40 head, 200,000c/head), and both `dairyBootstrapPath` and `mix_tmr` were traced rather than assumed.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2` and `3` specified, not executed |
| Ruleset | selection `standard`; resolved `realism_v1` (run-config.ts#resolveRunConfig hard-codes it) |
| Opening scenario | canonical `standard` (opening-scenarios.ts#CANONICAL_OPENING_ID) |
| Observability / detail | `full`; livestock detail requested `herd`, resolved `individual` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730-day carryover checks are source-derived, not executed |

## Evidence classes

- **source-verified** - read directly in `src/farmbench/**` for this audit (the large majority of claims).
- **committed-artifact** - catalog JSON, lat.md prose, README/CHANGELOG statements, and prior `prompt_results/` text.
- **runtime-probed** - none. No probe was authorized and none was run.
- **historical** - prior reports in this folder, used only for the "Resolved since prior audit" section.

No tests, lint, typecheck, `lat check`, full check chain or live provider was run. Runtime behavior is therefore not re-probed; every behavioral verdict below is source-derived.

## Overall verdict

**Partially functional.**

Separate results:

- **Technical support - partially functional.** The core chains are wired end to end: TMR completeness and hazard debits, mixer and parlor calibration debits, per-session milking with stalls and crew hours, parlor wear and breakdown downtime, SCC/mastitis progression, tank temperature physics with a graded dump share, one shared milk outlet gate across processor and six alternate outlets while a dairy herd exists, once-keyed repairs/CIP/product-spill cleanup, and milk/feed/NAV settlement through the single ledger. The gaps are structural: the milk quality/quarantine gate is skipped when no live dairy herd exists, a herd-bound bulk tank can be sold leaving a dangling reference that blocks milking, the bulk tank is not a prerequisite for milking at all, the 2,000 L capacity check is off by one collect, the TMR mixer cannot break down or catch fire from its live operation, its 75 hp tractor requirement is never enforced, the Night milk-dump "loss" is P&L-neutral, the tank accumulates no wear, the dairy bootstrap helper is dead and contradicts the mixer tool, the quoted milk-disposal cost is never posted, a broken parlor repairs itself free after two days, and lay-up gating differs between the parlor and the tank.
- **Economic result - partially functional, capital-gated, not probed.** The dairy enterprise has a real operating margin in the source model (6 cows at the calibrated 85-100 lb/day peak sells ~500+ lb/day at the 42c/lb catalog milk price against 22 kg/head/day feed), but the 28-day parlor lead, the 9,000,000c new parlor, 2,200,000c tank and 3,500,000c mixer (plus a 6-head minimum herd at 200,000c/head) mean the equipment haircut and lead time dominate year 1. Technically the benchmark can be run without a tank, but doing so forfeits the 2,000 L cap and the tank cooler gate. Exact year-1 NAV is not claimed without a probe.

## Highest-severity findings

1. **High FB-10-01** - stored milk settles with no quality/quarantine gate when no live dairy herd exists (`sellLivestockProduct` gates on `welfareHerds.length > 0`), so a frozen low-grade or quarantined milk lot can sell at the catalog base after the herd is sold or dies.
2. **High FB-10-02** - `sell_machine`/auction do not treat a herd-bound bulk tank (`herd.tankMachineId`) as in use, leaving a dangling reference that makes `collect` refuse `COOLER_UNAVAILABLE` until another tank is bound; `assertLivestock` accepts any non-empty string.

No Critical finding was proven: no path was shown to mint cash or NAV from thin air, and the main settles remain balanced and once-keyed.

## Coverage caveats

- Runtime not re-probed; no probe authorized. Seed repeats 2/3 and the 730-day carryover were not executed.
- The opening farm has no dairy herd and none of the three assets; every dairy chain is capital-gated and was traced from source rather than executed.
- `dairyBootstrapPath` has no caller anywhere in `src/farmbench`, so the published bootstrap is a dead helper, not an observable path.
