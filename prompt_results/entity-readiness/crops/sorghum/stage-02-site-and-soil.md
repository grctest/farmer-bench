# Stage 2 – Site and soil: best and worst ground

**Stage question:** Does the crop decision path read soil class, pH, trafficability, compaction/stones and rotation history, and does sorghum get the stubble/mulch credit and pathogen pressure a sorghum year implies?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass – field status and planting tools expose soil gates | source-verified |
| Reachable | Pass – agent can inspect soil before committing | source-verified |
| Executed | Pass – trafficability blocks untrafficable work | source-verified |
| Effective | Pass – pH, compaction, rotation host grouping feed quality | source-verified |
| Observable & recoverable | Pass – `soilTrafficabilityReason` published | source-verified |
| Settled & durable | Pass – soil state persists in field state | source-verified |
| Repeatable & economical | Pass – no state corruption; economics per stage 13 | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Trafficability gate on field work | `agronomy.ts:1403`; `coop-system.ts:866,1096` | SV | live |
| Trafficability reason surfaced | `machinery-system.ts:195,304`; `observe-views.ts:321` | SV | live |
| pH quality factor | `agronomy.ts:2012`; `nutrient-demand.ts:760` | SV | live |
| Mulch/no-till bonus includes sorghum | `timing-curves.ts:1145` (`MULCH_BONUS_CROPS`) | SV | includes `sorghum` |
| Rotation pathogen host group | `crop-quality.ts:1606-1623` (`sorghum` = `sorghum_small_grain`) | SV | shared with small grains |
| Pathogen pressure consumed | `crop-quality.ts:672` (`refinedRotationQualityFactor`) → `agronomy.ts:2031` | SV | live |
| No-till refuses till | `tillageSystemForbids` used in `coop-system.ts:866` | SV | refuses |

## Trace

`get_field_status`/planting handler → soil state (`field.soil`) → `isTrafficable`/`soilTrafficabilityReason` gate → work-order activation (`machinery-system.ts`) → `refinedRotationQualityFactor` (`crop-quality.ts:640`) reads the bounded four-season history and host-group pressure → `managementQuality` in `agronomy.ts:2031-2045` → daily quality product → harvest grade.

## Source-verified specifics

- Sorghum and the small grains share the `sorghum_small_grain` pathogen host group (`crop-quality.ts:1618-1623`), so a preceding sorghum or wheat year raises inoculum as the prompt expects.
- The legume-predecessor quality credit is `+2%` (`field-history.ts:legumePredecessorQualityCredit`), only for eligible successors.

## Gaps

- No sorghum-specific soil defect found. Compaction/stone penalties were not re-derived line by line; they are shared crop machinery outside this entity's unique path.
