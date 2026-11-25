# Stage 4 — Shelter mitigation

**Verdict: Fully ready (with a discovery caveat).** `shelterThermalRelief`/`mitigateThermalLoad` are called in the live tick, the shelter action mutates real state and posts cash, and the ≥35 °C load that relief cuts is reachable.

## What works

- `src/farmbench/engine/livestock-ration.ts#shelterThermalRelief` (`livestock-ration.ts:834-875`) returns heat multipliers of 1.0 (open), 0.8 (windbreak), 0.6 (shelter) and 0.5 (barn); `#mitigateThermalLoad` (`livestock-ration.ts:747-775`) applies the heat leg when tMax ≥32 °C and scales mortality by `min(heatFactor,coldFactor)`.
- Both are invoked from `thermalReserveForHerd` (`livestock-tick.ts:197-204`), whose outputs feed health, mortality and `stressLoad` settlement; a `THERMAL_SHELTERED` notice is posted at Night (`livestock-tick.ts:205-214`).
- The public action is a real mutation: `src/farmbench/tools/livestock/registry-livestock-followups.ts#shelterFollowup` (`registry-livestock-followups.ts:783-850`, dispatched at `:1061`) validates `shelterKind` or the `kind` alias, charges $0/$80/$220/$600 for open/windbreak/shelter/barn through a balanced ledger entry, persists `herd.shelterKind`, and updates `finance.cashCents`.
- `move_herd` also derives shelter from the target facility (`tools/registry/housing.ts:291-316` via `housing.ts#herdHousingSeams`), so a barn move is a mitigation too.

## What is broken / missing for an agent

- The `manage_livestock` tool description omits `shelter` from its advertised action list; only the schema key is present. A tool-caller following the description would never deploy shade/cooling.
- There is no dedicated cooling tool (e.g. `set_shelter`), so the whole edge depends on guessing the `shelter` action string plus a `shelterKind` value.

## How to fix

- Add `shelter` to the `manage_livestock` description with the four kinds and fees; optionally add a thin typed `set_shelter` tool with a `{herdId, shelterKind}` schema and reference it from the heat alert.

## Citations

`lat.md/tool-domains#Schema fallbacks`; `lat.md/tool-catalog#Field and animals`; `lat.md/livestock-systems#Nutrition and growth`; `src/farmbench/engine/livestock-ration.ts:747-775,834-875`; `src/farmbench/engine/livestock-tick.ts:172-214`; `src/farmbench/tools/livestock/registry-livestock-followups.ts:783-850,1061`; `src/farmbench/tools/registry/housing.ts:291-316`; `src/farmbench/engine/housing.ts:53-65`.
