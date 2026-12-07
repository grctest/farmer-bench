# Stage 5 — Capital and NAV

`buy_automation`, `buy_sensor`, `get_nav_breakdown`: equipment/cash postings,
condition-based residual value, sensor residuals, forced-liquidation haircuts, no
pure-loss or double-count treatment.

## Tools / symbols

- `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` (146-239),
  `#serviceAutomationAsset` (462-503), `#sellAutomationAsset` (505-...)
- `src/farmbench/engine/scoring.ts#automationCapitalCents`, `#sensorCapitalCents`,
  `#assembleNav`, `#scoreFarmRun`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | buy_automation / buy_sensor / get_nav_breakdown registered | source-verified |
| Reachable | cash ≥ capital; scale gate | source-verified |
| Executed | purchase posts equipment debit / cash credit | source-verified |
| Effective | NAV reads condition-based residual | source-verified |
| Observable | nav breakdown discloses buckets | source-verified |
| Settled/durable | unique asset ids via sequence high-water mark | source-verified |
| Repeatable | duplicate refused; sale removes asset | source-verified |

## Trace

- **Purchase posting:** `equipment` debit / `cash` credit at `capitalCents`
  (`automation-assets.ts:191-207`).
- **Residual value:** `sellAutomationAsset` proceeds = `capitalCents * conditionPct / 100`
  (`:515-516`); NAV reads a condition-based residual via `automationCapitalOk`.
- **Sensor residual:** `sensorCapitalCents` in scoring.
- **Sale clears installed capacity:** selling the auto-transfer generator zeroes
  generatorKw/fuel/autoTransfer (`:538-547`) so no free backup remains.
- **Maintenance capitalisation:** `serviceAutomationAsset` debits `equipment` (an asset
  account) rather than an expense → **L-39-B**.

## Assessment

**Partially functional.** Capital and residual value are tracked and the generator sale is
not a pure gift, but maintenance is capitalised into equipment, inflating the asset
balance and bypassing income (L-39-B).
