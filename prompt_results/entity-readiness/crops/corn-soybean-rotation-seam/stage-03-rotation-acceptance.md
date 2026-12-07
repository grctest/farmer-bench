# Stage 3 – Rotation acceptance

**Stage question:** Do `rotationAcceptance` and `plantingRotationQuality` give a soybean year a real establishment bonus that a corn-in-a-row year lacks?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass – strict policy exposed on planting | source-verified |
| Reachable | Pass – planting handler consults it | source-verified |
| Executed | Pass – `rotationAcceptance` live | source-verified |
| Effective | **Partial** – penalty is real; planting-time quality helper is dead | source-verified |
| Observable & recoverable | Pass – reasons/enabling tool returned | source-verified |
| Settled & durable | Pass – history-derived | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| `rotationAcceptance` | `field-history.ts:138-200` | SV | penalty 0.7 floor |
| Interval 1 year for corn/soy | `crop-quality.ts:1643-1660` (`ROTATION_INTERVAL_YEARS`) | SV | both 1 |
| Strict rejection at planting | `tools/registry-work-order-planting.ts:1420-1442` | SV | live `ROTATION_REJECTED` |
| Zone rotation penalty | `crop-zones.ts:1248`; `field-history.ts:538`; `agronomy.ts:2031-2045` | SV | live |
| `plantingRotationQuality` | `field-history.ts:644-667` | SV | **no caller** |
| `withPlantingHistoryQuality` | `field-history.ts:669-686` | SV | **no caller** |
| Legume-predecessor +2% | `field-history.ts:legumePredecessorQualityCredit`; `crop-quality.ts:640` `refinedRotationQualityFactor` | SV | live in agronomy |

## Trace

`plant_field` → strict policy → `rotationAcceptance({history, cropId, currentYearIndex, policy:'strict'})` → `yearsSinceHistoryCrop` + consecutive scan → penalty and reasons → accept/reject. Daily quality → `refinedRotationQualityFactor` + `zonedRotationPenaltyFactor` → management quality.

## Source-verified specifics

- Corn-in-a-row suffers a 0.04 consecutive penalty (0.96) while soybean after corn has 0 consecutive and interval satisfied (1.0), so a relative establishment difference exists through the live paths.
- The +2% legume-predecessor credit applies when soybean/alfalfa/cover_mix precedes an eligible successor (e.g. corn after soybean), i.e. it rewards the soybean→corn direction, not the corn→soybean direction.

## Gaps

- `plantingRotationQuality`/`withPlantingHistoryQuality` are dead; the prompt's stage-3 wording implies they are live. See SEAM-02.
- "Absolute legume bonus" (CS-02 in the prompt caveat) remains a design gap: the bonus is a relative 2%/interval penalty, not an absolute soybean establishment bonus.
