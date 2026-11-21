# Agent-readiness v3 audit: The body-condition and reserve farmer

Scenario prompt: `prompts/66-body-condition-reserve-farmer.md`
Output folder: `agent-readiness-v3/body-condition-reserve-farmer/`
Seed: `1` (deterministic, public dispatcher; no live model provider)

## Scope

One narrow strategy: a condition watcher whose edge is early warning. It scores body
condition, trends direction, projects feed/water cover, tops up before freezes and
shortages, and intervenes before mortality tiers bite. It does not formulate rations,
breed, run health programmes, or set price strategy except where a reserve decision
touches them. Farmer home life and succession are out of scope.

The question is whether this condition tech tree works end-to-end through the public
tool surface over a 365-day season - not whether the whole farming life works.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md`, excluding `lat.md/tests/**`,
   `lat.md/.cache/**`, `plans/`, and `deferred/`. Focus docs: `nutrient-herd-detail.md`,
   `livestock-systems.md`, `livestock.md`, `crops.md`, `tool-domains.md`, `tool-catalog.md`.
2. This is a NEW prompt (66); no `agent-readiness/` or `agent-readiness-v2/` folder exists
   for this scenario, so no prior findings were inherited.
3. Adopted the persona and probed seed 1 through `createRun`/`createSession`/`invokeTool`
   (Bun, public dispatcher only). Probes covered orientation, condition tracking,
   feed/water top-ups, forage budgeting, a 14-day neglect run, and post-collapse recovery.
4. Traced all seven section-3 stages for exposed / reachable / functional state mutation
   and settlement, then verified against the current source named in section 4.
5. Findings are derived from current code and seed-1 probes only; no v1/v2 line numbers reused.

## FRESH bottom line (current state)

**What works now.** The monitoring loop is genuinely live. `track_condition` seeds the
bounded 14-entry BCS buffer (`animal-care.ts#track_condition`), the Night tick appends to
it (`livestock-tick.ts:947`), and `get_welfare_report` returns a real least-squares trend
(`bcsTrend`) - a neglect probe produced `direction:"falling", slopePerEntry:-0.532` over
8 entries. `manage_livestock action=reserves` surfaces derived feed quality, frozen-water
fraction (real weather `tMinC`), usable reserves, and freeze/shortage alerts. Feed and
water top-ups settle into `feedReserveKg`/`waterReserveL` (500 kg and 4000 L verified).
`manage_forage action=budget` records head-day intent and `forageAlerts` reaches
`buildObservation`. Shortage mortality is real and fast: an untended 60-head herd fell
60 -> 26 (day 4) -> 10 (day 7) -> 0 (day 10), and identical top-ups averted the collapse.
Per-head hunger/thirst tiers and freeze fractions are wired in cohort detail and the tick.

**What breaks now.** The reserve cover projection that the whole edge depends on is
mis-scaled: `manage_livestock action=reserves` divides the herd-total reserve by a
*per-head* daily need, so 500 kg of layer feed reads 4545 days instead of ~76 (and
4000 L reads 9808 days). The warning only fires at literal zero. The advertised
`get_herd_status` omits water reserve, BCS trend, reserve days, and reports
`frozenFraction: 0` even on a -1.8 C day; the main `buildObservation` has no reserve or
condition alert at all, so the "early warning" is not surfaced where the agent looks.
The design-cited `dailyMortality` is dead code; live shortage mortality is an inline
duplicate in `updateLivestock`. Tier granularity is gated behind `realism_v1` detail.
Dead herds accept top-ups and keep their book value. Profitability is barely calibrated
to condition (auction pricing uses weight, not BCS). Most formerly-critical money/crash
items from earlier passes remain fixed; these are new, narrower monitoring-path findings.

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| F-01 | High | NEW (still-open) | Reserve cover days inflated ~head-count x; freeze/shortage alerts never fire before zero. |
| F-02 | Medium | NEW (still-open) | `get_herd_status` hides water reserve, trend and cover; freeze hardcoded to 0. |
| F-03 | Medium | NEW (still-open) | `dailyMortality` is dead code; live shortage mortality is an inline duplicate. |
| F-04 | Low | NEW (still-open) | Hunger/thirst tiers only exist under `realism_v1` cohort/individual detail. |
| F-05 | Medium | NEW (still-open) | No reserve/freeze/condition alert in `buildObservation`; care alerts need a prior chore. |
| F-06 | Low | NEW (still-open) | Zero-head herds accept top-ups and retain book value; no death/stranded-asset settlement. |
| F-07 | Medium | NEW (advisory, by design/external) | Vigilance prevents collapse but is weakly rewarded in NAV/sale condition; 365-day profit uncalibrated. |

Positive checks (no finding): `bodyConditionScore`/`bcsTrend`/`nextBcsHistory` live and exposed;
`waterFreezeFraction` applied in the Night tick; feed/water top-ups settle; `order_input`
and `manage_forage budget` express product/quantity/timing/budget; forage budget cover
alert reaches observation; hazard-lot notices fire.

## Document map

- [01-orientation.md](01-orientation.md) - stage 1: `get_herd_status` visibility.
- [02-scoring.md](02-scoring.md) - stage 2: BCS and direction trends.
- [03-reserves.md](03-reserves.md) - stage 3: cover, quality, nominal value (F-01, F-02).
- [04-shortage-tiers.md](04-shortage-tiers.md) - stage 4: allocation, tiers, freeze, drift (F-04).
- [05-mortality.md](05-mortality.md) - stage 5: daily mortality and top-up aversion (F-03).
- [06-recovery.md](06-recovery.md) - stage 6: reserve rebuilding, forage cover, rebound (F-06).
- [07-profit.md](07-profit.md) - stage 7: 365-day reward vs cosmetic monitoring (F-07).
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings and symbol-level fixes.

## Severity legend

- High - breaks the core edge; the agent's primary decision signal is wrong.
- Medium - material gap or misleading state; workaround exists but needs non-obvious tool knowledge.
- Low - calibration, gating, or hygiene issue with limited day-to-day impact.
- Status `NEW` - no v1/v2 audit existed for this scenario; finding is newly derived.
