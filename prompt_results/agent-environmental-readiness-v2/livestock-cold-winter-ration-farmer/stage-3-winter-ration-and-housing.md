# Stage 3 — Winter ration and housing

**Verdict: Rations mutate state; water-heated assumption is wrong for confined housing.**

## Design intent

`lat.md/community-welfare.md#Housing and pasture` expects winter housing and rations to mutate herd state, not merely warn.

## What works

- [source-verified] `winterRationForHousing` (`grazing.ts:459-499`) computes hay/silage/bedding demands from tMin and housing; the tick debits inventory via `topUpWinterReserve` (`livestock-tick.ts:1000-1032`).

## What is broken or missing for the agent

- [source-verified] `winterRationForHousing` has no `waterHeated` input and sets `const heated = input.housing === 'confined'` (`grazing.ts:467`), reporting `frozenWaterFraction = 0` for every confined herd (`:471,498-499`). The tick's own freeze check uses the separately purchased `herd.waterQuality?.heated || heatedTroughs` (`livestock-tick.ts:886`), so the ration read and settlement disagree (H1).

## How to fix

- Add `waterHeated: boolean` (default false) to `winterRationForHousing`, sourced from `herd.waterQuality?.heated` / `extendedSystems.waterOps.heatedTroughs`, and pass it from `get_winter_ration` (`tools/registry/field-work.ts:1387`).

## Renewal (current source)

Stage is partly functional: `winterRationForHousing` now accepts `waterHeated` and the tick debits inventory (`livestock-tick.ts:1000-1032`), but `get_winter_ration` omits the flag and confined housing still defaults to heated water (F1), disagreeing with settlement.
