# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree, plus
seven fixed-seed dispatcher probes on seed 1.

## Source symbol anchors (all resolve)

| Anchor | File | Exported | Occurrences in `src/` |
|---|---|---|---|
| `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS` | present | yes | 9 |
| `src/farmbench/engine/community.ts#applyCommunityComplaintEvents` | present | yes | 3 |
| `src/farmbench/engine/community.ts#recordNeighbourComplaint` | present | yes | 14 |
| `src/farmbench/engine/community.ts#adjustNeighbourStanding` | present | yes | 17 |
| `src/farmbench/engine/community.ts#communityStandingMultiplier` | present | yes | 12 |
| `src/farmbench/engine/community.ts#communityTermsMultiplier` | present | yes | 6 |
| `src/farmbench/engine/community.ts#nearestSensitiveNeighbour` | present | yes | 20 |
| `src/farmbench/engine/community.ts#communityConductScore` | present | yes | 3 |
| `src/farmbench/engine/community.ts#complaintStandingDelta` | present | yes | 7 |
| `src/farmbench/engine/community.ts#DRIFT_KIND_MAX_DISTANCE_KM` | present | yes | 2 |
| `src/farmbench/engine/community.ts#WATER_SETBACK_MIN_DISTANCE_M` | present | yes | 3 |
| `src/farmbench/engine/community.ts#WATER_SETBACK_NEIGHBOUR_ID` | present | yes | 2 |
| `src/farmbench/engine/community.ts#communityObservationBlock` | present | yes | 4 |
| `src/farmbench/engine/wildlife.ts#wildlifeAlerts` | present | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | present | yes | 16 |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | present | yes | 3 |

Additional files cited in the report: `src/farmbench/engine/observe-views.ts`,
`src/farmbench/engine/scoring.ts`, `src/farmbench/engine/run-config.ts`,
`src/farmbench/engine/lease-engine.ts`, `src/farmbench/engine/crop-interventions.ts`,
`src/farmbench/tools/registry/community.ts`, `src/farmbench/tools/registry.ts`,
`src/farmbench/tools/work-order-planning.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`,
`src/farmbench/runner/lifecycle-drivers-environmental.ts` — all present.

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/community-welfare.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `README.md` | yes |

No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` content was
read. The required docs were read first; cross-references were only followed for
the community/standing mechanics.

## Probes executed (seed 1, public dispatcher + engine read models)

| Probe | Stage | Purpose | Output |
|---|---|---|---|
| `probes/probe-orientation.seed1.ts` | 1 | `get_observation`, `get_community`, `get_drift_risk`, `get_reputation` on a fresh run | `probe-orientation.seed1.out` |
| `probes/probe-complaint-observation.seed1.ts` | 1/3 | Observation `complaintChain`, alert and `standingLedger` after a causal runoff complaint | `probe-complaint-observation.seed1.out` |
| `probes/probe-taxonomy.seed1.ts` | 2 | `file_complaint` across all six kinds; catalog community events through the night consumer | `probe-taxonomy.seed1.out` |
| `probes/probe-recording.seed1.ts` | 3 | Causal night signals, replay, dedup, `respond_to_complaint`, completed-order noise bug | `probe-recording.seed1.out` |
| `probes/probe-standing.seed1.ts` | 4 | Multiplier table, complaint→standing→NAV ($4/point), daily docks, clamps | `probe-standing.seed1.out` |
| `probes/probe-proximity.seed1.ts` | 5 | Neighbour distance table, drift exposure, `get_drift_risk`, `wildlifeAlerts`, night crop_damage, far complaint | `probe-proximity.seed1.out` |
| `probes/probe-price-terms.seed1.ts` | 6 | `trade_with_neighbour` buy/sell prices at standing 0/20/50/80/100; band/co-op eligibility | `probe-price-terms.seed1.out` |
| `probes/probe-profit.seed1.ts` | 7 | 365-day calendar good (95) vs complaint (0) NAV comparison, hay sale, standing counterfactual | `probe-profit.seed1.out` |

All probes exited 0. Each `.out` file is the JSON stdout of its `.ts` script.

## What was not run

- A full standard-system 365-day `endPhase` loop: measured ~2.3 s per phase
  (90.8 s for 40 phases with validation; 75.1 s without), i.e. ≈56 min per
  year-arm in this sandbox. The 365-day profit probe drives the real complaint
  night consumer and `computeNav` on the calendar instead (see stage 7).
- No live model provider was invoked.

## Summary

- Anchors checked: 16; missing: 0; unexported: 0; zero-caller anchors: 1
  (`communityStandingNavHint`, reported as F12 and now removed).
- `lat.md` references unresolved: 0.
- Runtime probes: 8 files, seed 1, all passed.
- Findings: 4 Medium, 8 Low, 4 Info.

## Post-remediation verification (2026-12-30)

Targeted commands run from `/workspace/farmer-bench`:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/nuisance-complaint-remediation.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/engine/complaint-record-authority.test.ts tests/unit/w4-marketing.test.ts` | 21 pass, 0 fail |
| `bun test tests/unit/entity-readiness/workers-neighbour-farmer.test.ts tests/unit/tools/registry-wave13.test.ts` | all pass (registry required-arg case narrowed to `inspect_infrastructure_asset`) |
| `bun test tests/unit/final-cross-codes-schema.test.ts` | 4 pass, 2 pre-existing failures (`refinance_loan.loanId` projection, unrelated) |
| `bunx biome check --write <touched files>` | formatted; 3 pre-existing warnings (noShadow), 0 errors |

The new regression file `tests/unit/engine/nuisance-complaint-remediation.test.ts`
covers F1–F11 and the I1–I4 state-read projections:
- F1: complete work order emits no `COMPLAINT_NOISE`; queued does.
- F2/F5: drift targets `neighbour-hansen` (crop-matched farm); catalog noise
  targets `neighbour-town`; adjacent corn farm is a drift-exposed candidate.
- F3/F4: `respond_to_complaint` validates/settles with only `complaintId`;
  `get_reputation` validates and returns the whole graph with `{}`.
- F6: deer-damaged corn field complains to `neighbour-hansen`, not the creek.
- F7: high-severity runoff event docks more standing than low severity.
- F8: consecutive nights compound; filing stops at
  `MAX_CAUSAL_COMPLAINTS_PER_KIND_PER_SEASON`.
- F9/F10: observation neighbour rows carry `complaints`; `communityObservationBlock`
  and `communityReport` carry six `complaintKinds`, `standingEconomics` and
  `coopPremium`.
- F11: far `neighbour-coop` complaint returns `OUT_OF_RANGE` with no mutation.

Not run (per operator time-box): repo-wide test suite, typecheck, catalog/api
checks, golden regeneration, and the full 365-day `endPhase` loop.
