# Stage 5 — Creep zones

**Verdict: Fully ready.** The creep helper is live with real litter head, both outcomes are reachable, and the protection action mutates state.

## What works

- `src/farmbench/engine/livestock-ration.ts#assessCreepZone` (`:568-584`) returns `CREEP_OK` with zero loss when warmed, or `CREEP_CHILLED` losing `ceil(pigletsBorn × 0.25)` head.
- Live call: `herdDiscipline` gates on `calvedSwine` and passes `herd.creepZoneWarmed === true` plus `newbornHeadFor(herd)` (`livestock-husbandry.ts:298-306`); `newbornHeadFor` reads the tracked `newbornHead` written at farrowing/parturition and caps it to `herd.head` (`:124-130`, `registry-livestock-husbandry.ts:1420-1433`).
- Both branches are reachable: `manage_livestock action=microclimate creepZoneWarmed=true` writes the flag (`registry-livestock-husbandry.ts:1165,1192-1213`), so the OK branch now has a production caller — the prior hardcoded `assessCreepZone(false, 10)` is gone.
- `creepZoneWarmed` and `newbornHead` are in the generated schema and the newborn alert points at `manage_livestock`.

## What is broken / missing for an agent

- There is no dedicated `warm_creep_zone` tool or creep-specific status read; the agent must know the `microclimate` action and boolean argument.
- `newbornHeadFor` falls back to the whole herd when the optional field is absent, so a swine herd whose birth was recorded only through `colostrum.newborns` (not `newbornHead`) would over-count the cohort.

## How to fix

- Add a thin typed `set_creep_warmth` tool and a creep-status field in `get_herd_status`; make `newbornHeadFor` also consult `colostrum.newborns`.

## Citations

`lat.md/livestock-systems#Species-specific husbandry`; `src/farmbench/engine/livestock-ration.ts:568-584`; `src/farmbench/engine/livestock-husbandry.ts:124-130,298-306`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1120-1213,1420-1433`; `src/farmbench/engine/livestock-nutrition.ts:345-363`.
