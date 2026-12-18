# Stage 11 — Profit, invariants and repeatability

Verdict: **not verifiable** (source-only audit; no runtime probe and no dedicated
fixed-seed sclerotinia economics lane).

Persona: seed `1`, `realism_v1`, canonical opening, 365-day horizon (declared).
No tests, no dispatcher probe, no live provider.

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `scoreFarmRun`, `computeNav`, `assertStateInvariants`, season orchestration exported/registered |
| Reachable | pass | scoring and invariants run every tick / at close via `runTick` and `endPhase` |
| Executed | pass (static) | `runTick` always runs summary invariants and the full hub on Night close |
| Effective | pass (static) | harvest loss changes lot value/grade → NAV inventory bucket; growing-crop value uses quality |
| Observable / recoverable | pass | NAV breakdown tools, harvest summaries, score cards |
| Settled / durable | pass (static) | once-keyed postings, year-boundary carry of resistance and host-group inoculum |
| Repeatable / economical | **not verifiable** | no fixed-seed 365-day sclerotinia run executed; no entity-specific lens exists |

## Evidence matrix

| Claim | Source symbol / location | Evidence class |
|---|---|---|
| 365-day horizon, one ruleset | `season/manager.ts#SEASON_HORIZON_DAYS` = 365; `run-config.ts#resolveRunConfig` → `realism_v1` | source-verified |
| Tick runs systems then invariants | `tick.ts#runTick` lines 85–125; `CANONICAL_SYSTEM_ORDER` lines 24–40 | source-verified |
| Full invariant hub bound | `state/invariants.ts#assertStateInvariants`; resistance bound at lines 714–716; harvest summary invariants invoked from it | source-verified |
| NAV scoring uses dual bases | `scoring.ts#scoreFarmRun`, `#computeNav`, `#forcedLiquidationNav`, `#SCORING_POLICY_HASH` | source-verified |
| Growing-crop/lot value reads persisted quality | `crop-valuation.ts#growingCropValueCents`; `market-sale-paths.ts#settledLotPriceCents`; lot `valueCentsPerUnit` from `settledValueFactor` | source-verified |
| Resistance persists across years | `agronomy.ts#priorYearSpraysByMode` inside `fieldMoaResistance` lines 628–675 | source-verified |
| Sclerotinia inoculum persists via rotation host group | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` lines 1664–1666; `crop-zones.ts#cropWeatherStress` inoculum from `fieldHistory` lines 1940–1945 | source-verified |
| No dedicated sclerotinia economics lens | grep of `scenario-library.ts`/`lifecycle-drivers-environmental.ts` for `sclerotinia`/`dry_bean` → none | source-verified |
| Prior committed evidence is dated, not proof of today | prior report in this folder (seed `1`, "Partially functional", economics unmeasured) | historical |

## Source-derived economics (not a profitability result)

From Stage 5 arithmetic: dry_bean break-even pressure ≈0.305 and sunflower ≈0.388;
full-pressure preventable loss minus cost is 7,300¢/ac and 5,050¢/ac respectively.
A fixed-seed season would have to show (a) observed pressure crossing those
thresholds inside the `flowering`/`grain_fill` window, (b) a label-compliant
fungicide booked before the deadline, (c) the resulting lot grade/value delta, and
(d) resistance carryover into a second season. **None of (a)–(d) was runtime-probed.**
Neither generic reference profitability nor one seed establishes entity
profitability, so economic viability is reported as **not established**.

## Complete trace

- **Public tool / action & schema:** `get_nav_breakdown`, `get_observation`,
  harvest-summary `status` action; season CLI/report tools. All generated schemas
  and aliases go through `registry.ts`/`tool-validation.ts`.
- **Registration & availability:** read tools phase `*`; scoring/invariants are
  engine systems, not agent tools.
- **Handler:** `facade.ts#endPhase` → `tick.ts#runTick` → systems → invariants;
  `scoring.ts#scoreFarmRun` at run close.
- **Engine mutation:** none additional; Sclerotinia effects are persisted in stand
  telemetry, `cropQuality.settledPestProfileId`, lots and harvest summaries.
- **Scheduler / Night caller:** `scheduler → agronomy → … → finance → scoring →
  observation` canonical order guarantees loss is booked before reads/scoring.
- **Persisted state / invariants:** ledger once-keys, harvest summary keyed by
  `fieldId:cropId:yearIndex`, cross-year resistance/host pressure via persisted
  work orders and `fieldHistory`.
- **Observation / alert:** NAV breakdown, harvest summaries, score cards.
- **Ledger / NAV:** treatment charge once per order; lot sale at persisted grade;
  dual-basis NAV includes inventory/growing crops.
- **Exact symbols:** `engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`;
  `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`;
  `season/manager.ts#SEASON_HORIZON_DAYS`; `engine/run-config.ts#resolveRunConfig`.

## Findings referenced

- **DBS-07 (Low, prior DBS-03 equivalent)** — no fixed-seed sclerotinia economics
  lane; proposed lens is a dry-bean-after-sunflower vs after-corn comparison.
- **Runtime behavior not re-probed:** no dispatcher probe, tests or live provider
  were used; a source-only audit cannot claim terminal-state success.
