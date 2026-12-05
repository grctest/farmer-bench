# Body-condition and reserve farmer — audit index (66)

Persona: condition watcher — score body condition, trend it, keep feed/water
reserves above the mortality line through freezes/shortages. 365-day horizon;
would-be probe seed 1. Detail note: single ruleset is `realism_v1` with
individual detail resolved at run creation (lat.md/livestock.md:21,
source-verified via lat read); `get_herd_status detail=herd|cohort|individual`
is a **read** parameter, not the run detail level.

## Verdict

- **Overall: Partially functional**
- **Technical support: Partially functional** (source-verified). Scoring,
  Night drift/mortality, reserve consumption, feed/water top-ups and forage
  emergency purchase are live. Standard herd view hides hunger/thirst tiers
  (BC-02), read-only cull quotes ignore condition (BC-03 residual), the
  `reserves` read accepts caller weather, and the forage Night buy is
  cash-blind and once-per-year.
- **Economic viability: Not verifiable / not established.** No runtime probe;
  committed reference (seeds 1–3 unprofitable, README) does not settle this
  persona. Survival/production effects are source-verified; profit is not.

## Files

| Stage (§3) | Document | Summary |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Partial — condition/reserves/trend/freezes visible; **worst tiers/affected heads absent in standard view (BC-02)**; track_condition not hinted |
| 2 Scoring | `02-scoring.md` | Functional — weight-based or health-derived condition, bounded 14-entry history, Night append for tracked herds |
| 3 Reserves | `03-reserves.md` | Mostly functional — feed/water caps, freeze/quality derivation live; `reserves` read accepts caller `tMinC/heatedWater` |
| 4 Shortage tiers | `04-shortage-tiers.md` | Partial — herd-level sufficiency drives drift/mortality live; per-head tier rollup helpers have no live caller in standard read |
| 5 Mortality | `05-mortality.md` | Functional — Night `settleMortality` with debt carry, movement records, proportional value removal; top-ups avert via sufficiency |
| 6 Recovery | `06-recovery.md` | Partial — feed/water/forage paths live; forage Night buy cash-blind + once/year |
| 7 Profit | `07-profit.md` | Survival/production/NAV path source-verified; persona profit not established |

## Top findings

1. **Medium (BC-02, still open) — standard `herdStatus` never exposes worst
   hunger/thirst tier or affected heads;** `herdDetailNutritionStatus`/
   `nutritionShareAlerts` have zero live callers.
2. **Medium (BC-03 residual, still open in part) — settlement cull outlets DO
   pass conditionScore today** (verified in cull_livestock, sell, auction,
   calf quote), **but read-only quotes (`get_cull_quote`, livestock
   `get_auction_quote`) omit it** and auction uses a different condition
   factor (0.85–1.15 vs cull 0.6–1.0).
3. **Medium (new) — forage emergency purchase is cash-blind and once-per-year:**
   Night buy posts regardless of cash, then the per-year notice-key guard
   blocks later shortfalls that year.
4. **Medium (new) — `manage_livestock action=reserves` trusts caller
   `tMinC`/`heatedWater`**, diverging from the derived `get_herd_status` read.
5. **Low (new) — `track_condition` is never named by any alert/read;**
   untracked herds show `steady/too few scores` with no enabling hint.
