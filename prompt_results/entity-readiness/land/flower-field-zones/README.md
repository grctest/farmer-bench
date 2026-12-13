# flower_field_zones entity-readiness audit

- **Entity:** zoned fields for repeat-cut flowers (`cut_flowers`, `sunflower_flowers`) - per-zone cut counters, bunch units, grade, lot ids, fan-out, rollup and rotation memory.
- **Prompt:** `prompts/plan-prompt/land-09-flower-field-zones.md`
- **Target:** `prompt_results/entity-readiness/land/flower-field-zones/` (this folder, replacing the earlier run)
- **Evidence base:** current `src/farmbench` tree read directly, plus `lat.md/*.md` as intent only. No runtime probe, no `bun test`, no full check chain, no live model provider. Runtime behaviour is **not re-probed**.
- **Overall verdict:** **Partially functional** (technical) / **Not verifiable** (economic)
- **Technical support:** flower crop ids resolve; per-zone cut counters, `-cutN` lot ids, bunch units with null moisture/test weight, per-zone grades, zone-scoped work orders, `flower_cutter` specialty and cut labour are all wired. Gaps: the zoned cut bypasses the flower-cooler gate that the whole-field cut enforces, zoned stand advancement omits the per-zone quality bundle, and all zones of a field share one weather stream.
- **Economic result:** Not established. No fixed-seed run; four-cut bunch economics per zone are not claimed.
- **Seed / ruleset / scenario / horizon:** none executed. Intended record: seed 1, `realism_v1`, opening scenario, one flower field with 2-6 zones, 365 days, four cuts. In `verification.md`.

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity, catalog and zone creation | Functional | flower ids in `CROP_IDS`; zones 1-6 bounded |
| 2 | Per-zone planting and identity | Functional | per-zone stands, seed lot checks, idempotent commit |
| 3 | Per-zone GDD, maturity and repeat-cut parity | Partially functional | per-zone counter and shared readiness gate; no cross-zone parity record (FFZ-05) |
| 4 | Zone weather, soil and trafficability | Partially functional | per-zone soil; one shared weather stream (FFZ-03), no quality bundle (FFZ-02) |
| 5 | Zone-scoped cut work orders | Functional | fan-out, specialty, bloom/window refusal |
| 6 | Bunch/stem units and no bushel fallback | Functional | bunch unit, null moisture/test weight |
| 7 | Per-zone quality and unique lot IDs | Functional | `-cutN` lot id, state-derived grade |
| 8 | Heterogeneous-field rollup and observation | Functional | per-zone rows, no averaging away |
| 9 | Rotation memory and repeat seasons | Functional | zone histories mirror and cap |
| 10 | Failure modes and recovery | Partially functional | specific refusals; cooler gate missing (FFZ-01) |
| 11 | Profit, invariants and repeatability | Not verifiable | no runtime |

## Findings summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 1 |
| Medium | 2 |
| Low | 2 |

1. **FFZ-01 (High)** - A zoned flower cut bypasses the serviceable-cooler gate the whole-field cut enforces, so zone lots settle without a cooler while the same harvest on one field is queued. `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (1018-1104) vs `src/farmbench/engine/crop-completion.ts` (1442-1476); `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` (435).
2. **FFZ-02 (Medium)** - Zoned stand advancement never supplies the `quality` bundle, so water, nutrient, pest, physical and management quality stay at their neutral 1 in `advanceZoneTick`; only thermal/kill channels apply. `src/farmbench/engine/agronomy.ts` (2078-2120); `src/farmbench/engine/crop-zones.ts#advanceZoneTick` (751-790).
3. **FFZ-03 (Medium)** - Per-zone weather does not exist: every zone of a field receives the same `localWeather`, WFPS, pond depth, hail intensity and frost minimum. `src/farmbench/engine/agronomy.ts` (2060-2120); `src/farmbench/engine/crop-zones.ts#advanceAllZones` (863-890).
4. **FFZ-04 (Low)** - `ZONE_GDD_TARGETS`/`ZONE_GDD_BASE_C` have no flower entries, so direct strip planting falls back to 1200 GDD / 10 °C; the work-order commit path passes catalog values. `src/farmbench/engine/crop-zones.ts` (153-188, 523-524).
5. **FFZ-05 (Low)** - No cross-zone cut parity or documented skip: each zone's `cutsThisYear` advances independently. `src/farmbench/engine/crop-zones.ts#harvestZone` (1449-1486).

See `findings-and-fixes.md` and `verification.md`.
