# Stage 8 — Profit, invariants and repeatability

**Stage verdict: Partially functional (source-verified; runtime not re-probed).**
The release loop is repeatable and invariants validate the release records, but
a consumed input lot keeps its full inventory value (P-01), so the economic
picture is not reliable. No fixed-seed dispatcher run was executed.

## Audited entity and scenario

- Entity: `predatory_mite`, 2,000¢/ac, 0.25 efficacy, 28-day window.
- Probe coordinates (recorded, not executed): seed
  `predatory-mite-audit-2026`, ruleset `realism_v1`, opening `standard`,
  horizon 365 days / 1,460 ticks.

## Technical support result

**Supported by source, with gaps.** The whole operational loop resolves:

- identity/profile (stage 1) → exposed and discoverable;
- release action and cost (stage 2) → charged, dated, capped, refused safely;
- live suppression seam (stage 3) → reaches harvest quality;
- pest interaction (stage 4) → works for the real target on soybean;
- expiry/repeatability (stage 5) → deterministic, active-only cap;
- observation/alerts (stage 6) → active releases disclosed;
- failure modes (stage 7) → specific, non-destructive codes.

Gaps: P-01 (NAV), P-07 (alert steers to chemistry), P-02/P-03 documentation
drift, and no runtime proof.

## Economic result (source arithmetic only — not verified)

- **Cost.** `costCents = round(field.acres * 2000)`; the opening `F-001` is 40
  acres → **80,000¢ ($800) per release**, i.e. **2,000¢ per acre**.
- **Benefit ceiling.** `BENEFICIAL_PROFILES.predatory_mite.efficacy = 0.25`.
  The target profile `two_spotted_spider_mite.maxYieldLossPct = 0.30`
  (`pests.ts:379`); the settlement floor is taken from the settled profile
  (`profileForCropState` typically picks `soybean_aphid`, `maxYieldLossPct =
  0.20` → floor 0.80). At the soybean ceiling of 70 bu/ac × $11.50/bu = $805/ac
  gross (`catalog/data/crops/soybean.json`):
  - max recovery at the 30% spider-mite ceiling ≈ `0.25 × 0.30 × 805 = $60.4/ac`;
  - max recovery at the 20% aphid floor ≈ `0.25 × 0.20 × 805 = $40.25/ac`;
  - break-even untreated loss avoidance = `$20 / (0.25 × $805) ≈ 10%` of gross
    crop value over the active window.
- **Caveats.** The effect lands through `cumulativeQuality` (test weight, grade,
  `valueFactor`) and only reaches yield when `pestQuality` is the binding
  minimum in `dailyGrowthSufficiency`. The 28-day window is clipped at the year
  boundary (P-05), and the per-`each` lot path asks the agent to pay twice
  (P-04). The inventory-valuation defect (P-01) inflates the scored NAV.
- **Conclusion.** Source arithmetic shows a plausible economic band but no
  evidence of profitability for this seed; do not treat this as a measured
  result.

## Invariants

`assertStateInvariants` includes `assertCropAnimalCareState`
(`invariants-extra.ts:518-565`), which:

- bounds active releases per field (`activeReleases.length >
  MAX_BENEFICIAL_RELEASES_PER_FIELD` throws);
- requires globally unique release ids across fields;
- requires `isBeneficialId(release.beneficialId)`;
- requires `untilDay >= releasedDay` and `untilDay <= 365`.

`assertHistoryAndGradedLots` (`invariants-extra.ts:2620-2626`) requires
`beneficial:*` lot `quantity >= 0`. There is no invariant tying a beneficial
lot's `valueCents` to its remaining `quantity`, which is why P-01 survives the
tick, and there is no bound on `releasedDay` or `releasedYearIndex` (P-10).

## Repeatability

- `isActiveBeneficialRelease` filters by `releasedYearIndex ===
  clock.yearIndex`, so a second season starts with zero active releases and the
  cap is free.
- `field.beneficials` persists across ticks (no tick writer); adding a new
  release compacts inactive history (P-09).
- `assertStateInvariants` is called on every tick by `runTick`
  (`src/farmbench/engine/tick.ts:121-123`), so any malformed release state is
  rejected at tick time.

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| Cost = `round(acres * 2000)`; 40 ac → 80,000¢ | `source-verified` | `beneficials.ts:168-171`; `scenario.ts:702-704` (F-001 = 40 ac) |
| Soybean ceiling / price | `source-verified` | `src/farmbench/catalog/data/crops/soybean.json` (70 bu/ac, 1150¢/bu) |
| Max yield-loss bands | `source-verified` | `pests.ts:368-399` (`two_spotted_spider_mite` 0.3, `soybean_aphid` 0.2) |
| Quality → cumulative quality → harvest value | `source-verified` | `agronomy.ts:2066`; `phenology.ts:847-867`; `crop-completion-harvest.ts:1381, 1468-1552` |
| Invariant validates release cap/ids/window | `source-verified` | `invariants-extra.ts:537-565` |
| Invariant validates beneficial lot quantity only | `source-verified` | `invariants-extra.ts:2620-2626` |
| Invariants run every tick | `source-verified` | `tick.ts:121-123` |
| Year-boundary winter-kill / active-only cap | `source-verified` | `beneficials.ts:75-84`, `148-154` |
| NAV sums lot `valueCents` | `source-verified` | `scoring.ts#collectRawSums` (851-855) |
| Committed test pins 28-day window | `committed-artifact` | `tests/unit/engine/beneficial-window.test.ts` |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `release_beneficials`; reads via `scout_field`, `get_observation`, `get_nav_breakdown` |
| Exact schema | stage 2 |
| Registration / availability | stage 2 |
| Handler | `field-work.ts#release_beneficials` |
| Engine mutation | `beneficials.ts#releaseBeneficials`; harvest settlement through `agronomy.ts` |
| Scheduler / Night caller | agronomy night settlement; `runTick` invariant gate |
| Persisted state / invariants | `field.beneficials`, `field.cropQuality`, `cropStand.cumulativeQuality`, inventory lot, ledger |
| Observation / alert | `scout_field`, `get_observation`, `beneficialExpiryAlerts` |
| Ledger / NAV settlement | ledger debit `crop_protection`/credit `cash`; NAV via cash + inventory (defective, P-01) + harvested lot value |
| Evidence class | `source-verified` (no runtime result) |
