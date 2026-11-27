# Step 5 — Ruleset isolation

Verify a standard run stays bit-identical with or without realism code present, and realism draws use gated streams.

## Source-verified isolation seams

- `src/farmbench/engine/run-config.ts:62-76` — `STANDARD_SPATIAL = { cellM: 10, zonesEnabled: false, gridEnabled: false }`, `REALISM_SPATIAL = { cellM: 1, zonesEnabled: true, gridEnabled: true }`. `:98` `parseRulesetId` accepts only `standard`/`realism_v1`; `:113` `parseSpatialCellM` admits 1/5/10; `:129` `parseLivestockDetail` admits herd/cohort/individual; `:144-184` `resolveSpatialConfig`/`resolveLivestockDetail` force standard off for zones/grid/cohort. `:318-337` `isCanonicalStandardConfig` prevents stamping a canonical standard config onto hashed state.
- `src/farmbench/engine/state/types.ts#FarmState` is `FarmCore & Partial<ExtendedFarmSystems>` (`lat.md/state-model.md:5,11`), so absent realism keys are omitted by canonical serialization (`canonical.ts:139-157`) rather than written as `undefined`.
- `src/farmbench/core/rng.ts:64-66` publishes dedicated gated streams `grid.soil`, `grid.weather_noise`, `herd.individual` and many realism-specific names; `lat.md/design-decisions.md:43-49` states standard runs never allocate realism structures.
- `src/farmbench/engine/tick.ts:87-89,113-127` throws on system-set divergence so a ruleset cannot silently add/remove physics slots.

## Runtime-probed isolation checks

```
$ bun run golden           EXIT=0   (whole no-op run hashes match committed fixtures)
$ bun run reference:check  EXIT=0   (scripted-year baseline unchanged)
$ bun run catalog          EXIT=0
$ bun test tests/unit/engine/realism-legacy.test.ts tests/unit/engine/canonical-omission.test.ts
    (not run in this audit — no claim made)
```

Golden passing is consistent with standard hashes staying legacy-identical in this tree. A full standard-vs-realism A/B hash comparison across a 1,460-tick season was **not** performed; this audit relies on the source seams plus the golden/reference gates.

## Stated gap

`lat.md/code-quality-improvements.md:50` records that explicit-vs-implicit `standard` ruleset unification is *not applied* and that `runRunCommand` (`src/farmbench/cli/commands/run.ts`) accepts both `standard` and `realism_v1` as distinct ids. This affects CLI ergonomics and seed/config disclosure, not the hash isolation contract itself (F2 is the related default-seed gap).

## Proposed fixes

No change to ruleset gating is recommended; keep `isCanonicalStandardConfig` and canonical omission intact. See F2 for seed default and F1 for ordering.
