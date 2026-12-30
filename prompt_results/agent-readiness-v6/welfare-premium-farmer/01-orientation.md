# Stage 1 — Orientation

Goal: a welfare-certified seller can read herd/farm welfare, bands, premium
multipliers, care ages, neglect, housing and transport readiness, and see that
the buyer-standard flag and the premium derive from the same persisted signals.

Seed / ruleset / opening / horizon: seed 1 (intended), `realism_v1`, canonical
`buildStartingState` (layer herd `H-001`, 60 head), 365 days / 1,460 ticks. No
runtime probe was executed.

## Evidence matrix

| # | Claim | Evidence | Class |
|---|---|---|---|
| 1.1 | `get_welfare_report` registered exactly once, phase `*`, domain `livestock`, order 91 | `src/farmbench/tools/registry/animal-care.ts:882-930` | source-verified |
| 1.2 | Report is derived, never stored: `herdWelfare` recomputes from `state` + `herd` + clock | `src/farmbench/engine/livestock-welfare.ts:93-227` | source-verified |
| 1.3 | Band, buyer flag and premium all come from the same `score` local | `livestock-welfare.ts:205-215` (`band: welfareBand(score)`, `meetsMinimumStandard: score >= WELFARE_MINIMUM_STANDARD`, `premiumMultiplier: welfarePremiumMultiplier(score)`) | source-verified |
| 1.4 | Farm aggregate reuses the same per-herd reports; head-weighted average | `livestock-welfare.ts:240-281` (`farmWelfare`) | source-verified |
| 1.5 | `meetsMinimumStandard` is `score >= 50`; `WELFARE_PREMIUM_FLOOR = 65`; `WELFARE_MAX_PREMIUM = 0.08` | `livestock-welfare.ts:21-31`; canonical `WELFARE_MINIMUM_STANDARD = 50` in `livestock-constants.ts:8` | source-verified |
| 1.6 | `farmMeetsWelfareStandard` gates **only** the welfare certification claim, not any sale outlet | sole live caller `src/farmbench/engine/certifications.ts:484`; reported (not gating) in `registry-livestock-depth.ts:604` | source-verified |
| 1.7 | `get_herd_status` (order 130, livestock, phase `*`) publishes per-herd `welfareScore` | `src/farmbench/tools/registry/foundation.ts:147-181`, `:392` | source-verified |
| 1.8 | `manage_livestock action=inspect` (order 81, `M/A/E`, `available: livestock.length > 0`) routes to `manageLivestock`; inspect with no herdId returns all herds | `src/farmbench/tools/livestock/livestock.ts:129-138`; `lat.md/tool-plumbing.md` | source-verified |
| 1.9 | Observation exposes `welfare` per herd (score, band, premium, eligible, components, issues) from the same report | `src/farmbench/engine/observe-alerts.ts:4979-5065` (`herdDecisionProjection`) | source-verified |
| 1.10 | Premium curve: score < 50 → 0.9..1.0; score ≥ 65 → 1 + min(1,(s−65)/35)·0.08 | `livestock-welfare.ts:74-90`; arithmetic | source-verified |
| 1.11 | Maximum reachable score is 98 (25 space + 20 housing + 20 health + 10 bedding + 10 SCC + 10 care + 3 procedure) → premium ceiling ×1.075 | arithmetic over the `herdWelfare` weights, `livestock-welfare.ts:107-220` | source-verified |
| 1.12 | `get_welfare_report` requires no livestock domain, returns farm-level average 100 with empty herds | `animal-care.ts:882-930` + `farmWelfare` empty branch | source-verified |
| 1.13 | `careDutyCoverage` maps lifecycle duty ids → care tasks | `src/farmbench/engine/care.ts:760-778` | source-verified |

## End-to-end trace (orientation)

1. **Exposure** — `get_welfare_report`: order 91, domain `livestock`, phase `*`,
   no `available` predicate, no `prerequisite`; provider-visible through
   `providerVisibleTools()` (`src/farmbench/tools/registry.ts:1006-1008`).
   Inputs: optional `herdId`. `get_herd_status`: order 130, domain `livestock`,
   hand-written schema (`herd_id`, `detail` enum, `cursor`, `limit`).
   `manage_livestock`: order 81, domain `livestock`, phase `M/A/E`,
   `available: state.livestock.length > 0`, prerequisite `livestock`.
2. **Reachability** — all three are available on the opening farm (one layer
   herd). No caller-forged values are read: the report takes only `herdId`.
3. **Execution** — `get_welfare_report` invoke → `herdWelfare(state, herd)` when
   an id is given, else `farmWelfare(state)`; pure, no mutation.
4. **Effect** — `score` is driven by persisted `herd.head`, `HOUSING_GUIDE_MATRIX`
   housing points, `herd.healthPct`, `careStatus(herd).lastBeddingDays`,
   `herd.scc`/`mastitis`, `careStatus(herd).healthPenaltyPerDay`, and
   `husbandryProcedureScore`.
5. **Observation** — `herdDecisionProjection` repeats score/band/premium/eligible
   plus component scores and issues; the same number is served by
   `get_herd_status` and `get_welfare_report`.
6. **Settlement** — the multiplier is consumed in stage 6 at sale outlets
   (`welfarePremiumMultiplier`), the floor in
   `processorDeliveryAcceptance` via `DELIVERY_WELFARE_FLOOR`.
7. **Durability** — derived from persisted state, nothing to persist; the
   inspected state seeds the next computation.

## Notes / defects found in this stage

- No duplication or shadow registration of the three tools; one entry each.
- The premium ceiling (×1.075 at the reachable max of 98, ×1.03 procedure at
  most) is small; report technically as "live" but economically modest. See
  finding **WP-13** (profit ceiling) in `findings-and-fixes.md`.
- `farmMeetsWelfareStandard` is a certification gate, not a sale gate — the
  prompt warns against assuming otherwise; verified.
