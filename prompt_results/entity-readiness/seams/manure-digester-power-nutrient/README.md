# Manure -> digester -> power -> nutrient seam - four-entity readiness audit

Prompt: `prompts/plan-prompt/seams-03-manure-digester-power-nutrient.md`

Evidence base: **source-only**; no dispatcher probe, no test run, no model provider.
Fixed setup for any future probe: seed **42**, current ruleset (`realism_v1`),
opening scenario "standard diversified farm", horizon **365 days**.

## Overall verdict

**Partially functional.**

- **Technical result: Partially functional.** The four legs are registered,
  reachable and wired to real engine mutations: the herd-gated build
  (`buildDigester`), the once-per-year biogas settlement with a digestate
  inventory lot (`settleBiogasRevenue`), the shared soil nutrient writer
  (`applyDigestate` -> `applyNutrients`) and the metered-export lien gate
  (`powerExportLienBlock` -> `lienSaleGuard`). But the nutrient hand-off credits
  nitrogen only and its kg/ha rate grows with field size, the annual-settlement
  idempotency is keyed to the asset lifecycle rather than the farm year (a
  retire + rebuild in one year pays twice and duplicates the digestate lot id),
  and the lien block names the wrong enabling tool until a payoff is posted.
- **Economic result: Marginal / not demonstrated.** At 150 head one season
  returns 1,000,000c flat cash against 2,000,000c capital, a 1,200,000c
  structure mark and a 200,000c decommission payable; the settlement also pays
  4,500c for the digestate coproduct. One-season NAV delta is about -1,500c,
  while `digesterNavDeltaCents()` advertises 0 and the build result returns it
  as `navDeltaCents` although immediate NAV falls 1,000,000c.

Runtime behaviour: **not re-probed.**

## Index

| Document | Section-3 stage |
|---|---|
| [stage-01-feedstock-gate.md](stage-01-feedstock-gate.md) | 1. Feedstock gate and digester build |
| [stage-02-annual-settlement.md](stage-02-annual-settlement.md) | 2. Annual biogas settlement |
| [stage-03-digestate-inventory.md](stage-03-digestate-inventory.md) | 3. Digestate as inventory |
| [stage-04-nutrient-handoff.md](stage-04-nutrient-handoff.md) | 4. Nutrient hand-off |
| [stage-05-power-lien.md](stage-05-power-lien.md) | 5. Power export and lien gate |
| [stage-06-recovery-year-boundary.md](stage-06-recovery-year-boundary.md) | 6. Recovery and year boundary |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](verification.md) | What was and was not verified |

## Finding counts

Critical 0 - High 2 - Medium 1 - Low 5. See
[findings-and-fixes.md](findings-and-fixes.md).

## Seam verdict per stage

| Stage | Exposed | Reachable | Executed | Effective | Observable | Durable | Verdict |
|---|---|---|---|---|---|---|---|
| 1 Feedstock gate | pass | pass | pass | partial | partial | pass | partially functional |
| 2 Annual settlement | pass | pass | pass | partial | partial | partial | partially functional |
| 3 Digestate inventory | pass | pass | pass | pass | pass | pass | functional |
| 4 Nutrient hand-off | pass | pass | pass | **fail** | partial | pass | partially functional |
| 5 Power and lien | pass | pass | pass | pass | partial | pass | functional (tool hint defect) |
| 6 Recovery / year boundary | pass | pass | partial | partial | pass | **fail** | partially functional |

## Published terms checked against source

| Term | Value | Source | Match |
|---|---|---|---|
| Minimum herd | 100 head | `diversified-enterprises.ts:262` | yes |
| Capital | 2,000,000c | `diversified-enterprises.ts:287` | yes |
| Flat annual revenue | 1,000,000c (`BIOGAS_REVENUE_IS_FLAT = true`) | `diversified-enterprises.ts:288`, `:301` | yes |
| Digestate | 10 kg/head/season, 2c/kg value, 1c/kg handling | `diversified-enterprises.ts:291-294` | yes |
| Structure mark | 60% of capital | `diversified-enterprises.ts:268`, `:1188` | yes |
| Decommission share | 10% of capital | `diversified-enterprises.ts:270`, `:1122-1124` | yes |
| Power lien gate | `power_export` + every energy-site id | `diversification.ts:82-96` | yes |
| Digestate sale gate | `NOT_SELLABLE`, enabler `apply_digestate` | `diversified-enterprises.ts:318-325` | yes |
