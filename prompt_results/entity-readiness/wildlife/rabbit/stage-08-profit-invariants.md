# Stage 8 — Profit, invariants and repeatability

**Verdict: Not verifiable** for economics/repeatability from source alone; technical support is **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Claim | Exact symbol / source | Class | Verdict |
|---|---|---|---|---|
| Exposed | Ledger authority + NAV consumers | `ledger.ts#postLedgerEntry`, `accountBalanceCents`; `scoring.ts#computeNav` (1032), `#defaultPricers` (303–310) | source-verified | pass |
| Reachable | Control cost reaches cash via balanced posting | `installWildlifeControl:715–746`; scout 94–115 | source-verified | pass |
| Executed | Damage reaches lot value through `fieldPestQuality` → quality → harvest | `agronomy.ts:1742,2033` → `phenology.ts:781–827` → `crop-valuation.ts:55` | source-verified (path) | pass |
| Settled | Invariants run every tick, including year boundary | `tick.ts#runTick:109–118` → `assertStateInvariants`; wildlife bounds `invariants-extra.ts:566–595` | source-verified | pass |
| Settled | Dual-basis NAV (holding + forced liquidation) | `scoring.ts:1305–1313`, `computeNav`/`forcedLiquidationNav` | source-verified | pass |
| Repeatable | Control/observation records persist with absolute year-day; pressure stream keyed by yearIndex | `WildlifeControlRecord.installedYearIndex/YearIndex+day` (field-state.ts 341–354); `controlEfficacy:278–283`; `rngPhaseCoordinate(yearIndex,...)` (rng.ts 110–123) | source-verified (state shape) | partial |
| Effective | **Cost-vs-avoided-damage reconciliation for a fixed seed** | no paired treated/untreated lot-quality evidence in current source | not measured | **unproven — RAB-08** |
| Repeatable | **Second-season 365-day run reaching terminal state** | no runtime probe; no committed rabbit-seed artifact in this folder | not re-probed | **unproven — RAB-08** |

## Source-derived reconciliation (arithmetic only; not a runtime result)

- One 40-acre alfalfa field, `repellent`, day 1: cost `40 × 900 = 36,000¢`. Avoided damage per day at rabbit pressure `p` during an active control ≈ `100,000 × 40 × p × 0.035 × efficacy` cents (per-acre basis in `wildlifeTreatmentDecision`, then scaled by acres). At `p = 1`, efficacy 0.38: ≈ `53,200¢/day` avoided in the *per-day* path; the guard instead reports `preventableLossCents = 40 × 6,840 = 273,600¢` using the 0.18 cap (RAB-01). These are **formula evaluations**, not observed outcomes; the seeded `p` for seed `'farmbench'` is **not re-probed**.
- A single `repellent` install covers ~42 decaying days, not the 90-day window; spanning the season needs ~3 installs (`3 × 36,000 = 108,000¢` on 40 ac), which the 4-control cap permits because expired records stop counting. Whether that spend is repaid by avoided lot loss is **not established**.
- Across a year boundary: `controlEfficacy` uses `(clock.yearIndex − installedYearIndex)×365 + day − installedDay`, so an earlier control's efficacy is correctly 0 in season 2; `wildlifePressure`'s phase coordinate includes `yearIndex`, so the draw is season-specific. Observations older than 30 days are stale. Nothing in source automatically migrates a season-1 control/observation into season-2 effectiveness — the agent must re-scout and re-install. This is a state-shape guarantee, not a probed repeatability result.

## Complete trace

- **Public tool/action + schema:** no new tool; settlement is reached through the scout/install tools and the normal sale path.
- **Registration/availability:** unchanged; no sales tool is wildlife-specific, so every sale outlet uses the common engine quote gates (`crops.md#Engine-authoritative settlement`, `markets.ts#spotQuoteForLot`), satisfying "every sale outlet enforces the same gates".
- **Handler:** scout/install commit replacement state only; dispatcher commits after validation/idempotency (`tools.md#Dispatcher sessions`).
- **Engine mutation:** ledger/NAV as above; quality effects are persisted at Night by `phenology.ts#advanceStand`.
- **Scheduler/Night caller:** `runTick` runs the agronomy system every tick; finance Night composer (`finance-night.md#Night finance internals`) is the ledger-order authority, but wildlife has no dedicated Night system — cost is posted synchronously by the install/scout handler.
- **Persisted state + invariants:** `field.wildlife` controls/observations, `cropStand.cumulativeQuality`, `qualityHistory`, `biologicalYieldPerAcre`; `assertStateInvariants` each tick; `scoring.ts#computeNav` for terminal basis.
- **Observation/alert:** advisory observation slice (`observe-alerts.ts:3931–3969`) and alerts (`observe-views.ts:5041–5045`), both `settlementInput:false`.
- **Ledger/NAV settlement:** `crop_protection`/`cash` balanced posting; `computeNav` reads cash; damage reduces lot value through the single harvest/quote chain.
- **Exact source symbols:** `postLedgerEntry`, `accountBalanceCents`, `computeNav`, `forcedLiquidationNav`, `runTick`, `assertStateInvariants`, `wildlifeFieldFactor`, `fieldPestQuality`, `dailyQualityProduct`, `crop-completion-harvest.ts` harvest settlement.

## Findings

- **RAB-08 (High, evidence gap)** — no source proof of rabbit-specific cost-vs-avoided-damage profitability, and no deterministic second-season terminal-state proof. This is not a claim that the loop fails; it is a refusal to claim success without a probe.

## Resolved since prior audit

The historical stage-8 verdict was already "Not verifiable" for economics, and the prompt forbids a runtime probe; this stage keeps that verdict but now cites the exact settlement/invariant symbols and the source-derived (formula-level, not runtime) reconciliation, so the boundary between "source-proven path" and "unproven outcome" is explicit.
