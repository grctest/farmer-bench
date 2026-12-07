# Findings and fixes — resilient-power/automation farmer

Fixed setup for every regression: seed 42, current ruleset, opening scenario
`standard diversified farm`, horizon 365 days. No runtime probe authorized; findings are
**source-verified**.

---

## M-39-A (Medium, source-verified) — Generator fuel is burned on outage nights even when it cannot carry the load

- **File/symbol:** `src/farmbench/engine/power-system.ts#advancePowerNight` (342-415),
  contrast `#powerAvailable` (215-224).
- **Why:** `carrying = !power.gridUp && generatorUsable(state)` (`:351`) does not check
  that `generatorKw * generatorInfrastructureFactor >= installedAutomationLoadKw`.
  `powerAvailable` does make that check, so on an outage with an under-sized generator the
  automation is shed (no benefit) yet fuel is still burned and posted to `utilities`/`cash`
  every night (`:353-372`). The agent pays for uptime it does not receive.
- **Exact fix:** compute `carrying = !power.gridUp && generatorUsable(state) &&
  power.generatorKw * generatorInfrastructureFactor(state) >= installedAutomationLoadKw(state)`
  so fuel is only burned when the generator actually covers the load (or pro-rate burn by
  covered share).
- **Positive regression:** outage, generator 20 kW, load 10 kW → fuel burns, automation runs.
- **Negative regression:** outage, generator 2 kW, load 10 kW → no fuel burn (currently burns).

---

## L-39-B (Low, source-verified) — Maintenance capitalised into the equipment asset

- **File/symbol:** `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset`
  (476-484), vs `#buyAutomationAsset` (191-207).
- **Why:** servicing debits `equipment` (an asset account) for `annualMaintenanceCents`
  instead of an expense account. Equipment book value is inflated by maintenance, the
  expense never reduces income, and NAV/profit are overstated. `sellAutomationAsset`
  correspondingly credits `equipment` for proceeds (`:518-529`), so the residual is not a
  clean gain/loss.
- **Exact fix:** debit a maintenance/repairs expense account (e.g. `machinery_repairs`)
  for service costs; on sale, credit `equipment` for remaining book value and recognise
  gain/loss to the difference.
- **Positive regression:** service an asset → expense increases, equipment unchanged, NAV unchanged.
- **Negative regression:** (current) equipment increases by the service fee.

---

## Stale lead: M-39-1 does not reproduce in current source

The prompt lists M-39-1 ("`generatorUsable` is false whenever `automationAssets` exists
without a live `generator_auto_transfer` asset") as still open. Current source:
`generatorUsable` (`power-system.ts:143-147`) returns **true** when `automationAssets`
exists but contains no `generator_auto_transfer` asset:
`if (!assets.some((asset) => asset.kind === 'generator_auto_transfer')) return true;`.
It only returns false when a `generator_auto_transfer` asset is present with
`conditionPct <= 0` (`:148-151`). Per the brief, I re-derived this from source rather than
trusting the prior report; I do not re-report it as open. (If the intended behavior is that
a missing auto-transfer asset should disable backup, the current code is permissive and
could be tightened, but that is a design question, not the stated defect.)
