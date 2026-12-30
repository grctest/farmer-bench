# 08 Evidence and settlement

## Scope

Does a fixed-seed 365-day year produce observable evidence that composition
holds, or is it cosmetic?

## What exists

- `docs/reference/scripted-year-baseline.json` is the committed seed-1
  reference artifact, but it is `ruleset: "standard"` and contains no `zones`,
  `zoneProgress` or `committedZones` — it is context, not proof of zone
  composition.
- No committed year-scale artifact exercises realism zone commits; the
  `realism/bench/bench.json` file is a rendering benchmark, not a season trace.

## Fixed-seed evidence from this audit

`probes/probe-zone-commit-live.seed1.ts` exercises the live dispatcher path
(seed 1) and shows: two `ZONE_COMPLETE` notices, two committed zones, and the
composed field values observed through `get_observation`
(`weedSeedbank 0.19 → 0.18275 → 0.17587`, `phosphorusStratification 0.2 →
0.1673 → 0.14`), which match the documented composition after daily drift.

`probes/probe-zone-commit-engine.seed1.ts` proves the exact composition and
idempotency at the engine boundary, and `tests/unit/engine/work-orders-zones.test.ts`
pins the same contract in the suite.

The effect is not cosmetic: `weedSeedbank` and `phosphorusStratification` feed
`src/farmbench/engine/yield.ts#soilMemoryYieldFactor` → `engine/agronomy.ts`
crop settlement, so a zoned till changes the settled yield basis.

## Limitation

A full live 365-day dispatcher run is impractical here (simulated days cost
seconds each, so a year is tens of minutes). The audit therefore records the
year-scale evidence as **indirect**: fixed-seed live/engine probes, source and
test verification, and a `standard` reference artifact that does not carry
zone data.

## Result

**Mechanism is live and real; year-scale evidence is indirect.** No evidence
was found that composition is cosmetic.
