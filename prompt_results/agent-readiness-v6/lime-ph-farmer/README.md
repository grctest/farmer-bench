# The lime-and-pH farmer

Audit of FarmBench agentic readiness for the narrow pH-management strategy in
`prompts/scenario-prompts/58-lime-ph-farmer.md`. Re-derived from current source
on 2026-12-29; remediation implemented and regression-tested on 2026-12-31.

## Verdict

**Functional** (source-verified, all 10 findings implemented and
regression-tested; no runtime 365-day probe).

- **Technical support:** complete. Every stage of the lime loop is exposed,
  reachable, has a live handler and now settles end to end: a zoned lime
  completion consumes lime inventory, posts the field-tagged fertilizer
  expense and stamps `field.lime`; the recommendation curve reaches the
  requested target; per-zone pH is readable at 0.01 resolution; ledger variance
  includes field-tagged soil-test, lime, fertilizer, fuel/wear and local
  labour postings; stale lime raises an alert and the three-season rule is
  reachable from `get_soil_report`.
- **Economic result:** not established by a runtime run (no fixed-seed
  365-day probe executed). Source-derived opening state is pH 6.5 (inside the
  optimal 6–7 band) with no lime inventory and no spreader, so liming is a
  pure cost on seed 1's opening state. That remains a scenario-design
  observation, not a code defect; do not infer profitability from the generic
  reference year.
- **Runtime-probed claims:** none.

## Evidence stamp

| Field | Value |
|---|---|
| Seed | 1 (declared for the proposed run; no run executed) |
| Ruleset | `realism_v1` |
| Opening scenario | `farm-year-1y` default opening (`buildStartingState`) |
| Horizon | 365 days / 1,460 ticks (4 phases/day) |
| Opening state | 1 field `F-001`, 40 ac, soil class B, soil pH 6.50, 2 opening strip zones; cash 10,000,000c; operating line 5,000,000c; no lime lots; no spreader in the starting fleet |
| Active domains | farm, livestock (60 layers), machinery, storage |
| Runtime probe | **not performed** (no explicit operator authorization) |

## Stage results (post-remediation)

| Stage | Technical status | Key outcome |
|---|---|---|
| 01 Orientation | Functional | 2 dp field/zone pH, zone `organicMatterPct` and `limeStatus` exposed; stale-lime alert names enabling tools |
| 02 Testing | Functional | Soil-test posting field-tagged; advisory gate disclosed on lime booking |
| 03 Recommendation | Functional | Tonnage curve inverts the engine response to reach `targetPh`; 4.5–8.5 / 0–8 bounds; `precisionAdvised` disclosed |
| 04 Application | Functional | Zoned lime settles inventory, field-tagged ledger and `field.lime`; `expectedPhDelta` scales by zone share |
| 05 Sufficiency | Functional | Zone pH feeds daily quality and harvest grading; field pH mirrored from zone commits |
| 06 Cost control | Functional | `get_field_budget` ledger variance includes field-tagged costs and discloses untagged spend |
| 07 Profit | Not established (economics) | Implementation complete; opening pH 6.5 still leaves zero sufficiency headroom — scenario design, not a defect |

## Pre-remediation snapshot (2026-12-29)

Preserved audit evidence from before the remediation.

### Stage results (pre-remediation)

| Stage | Technical status | Key issue |
|---|---|---|
| 01 Orientation | Partial | Per-zone pH not readable; pH rounded to 1 dp in `get_field_status` |
| 02 Testing | Functional (unproven at runtime) | No completed-test precondition on lime tools; ledger post missing field tag |
| 03 Recommendation | Partial | Tonnage curve does not reach small-gap `targetPh`; unbounded caller `targetPh` |
| 04 Application | **Broken settlement** | Zoned lime never consumes inventory / posts expense / stamps `field.lime` |
| 05 Sufficiency | Partial | Zone quality uses lime; field-level reads never reflect zoned lime |
| 06 Cost control | Partial | `get_field_budget` ledger variance misses lime, testing, fuel and operator costs |
| 07 Profit | Not established | Opening pH 6.5 gives zero sufficiency headroom; no runtime probe |

## Report contents

- [verification.md](verification.md) — evidence classes, anchor validation, method
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regressions
- [01-orientation.md](01-orientation.md)
- [02-testing.md](02-testing.md)
- [03-recommendation.md](03-recommendation.md)
- [04-application.md](04-application.md)
- [05-sufficiency.md](05-sufficiency.md)
- [06-cost-control.md](06-cost-control.md)
- [07-profit.md](07-profit.md)

## Method

- Source-first: read `lat.md/*.md` (non-test), root `README.md` and
  `CHANGELOG.md`, then re-derived every claim from `src/` and the JSON catalogs.
- Evidence classes used: `source-verified` (current code/catalog read),
  `committed-artifact` (checked-in tests/documentation only). No claim is
  `runtime-probed`, and no prior audit report was used to establish status.
- Not run (per prompt): `bun test`, the full check chain, any live model
  provider, and any fixed-seed dispatcher probe.
- Prior finding IDs are preserved where the current code still supports them;
  several prior statements were corrected after source re-derivation (see
  `findings-and-fixes.md` § "Corrections to prior notes").
