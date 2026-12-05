# 104 — Verification (no execution)

Method: read/glob/grep only. No bash/tests/lint/typecheck/`lat check`/providers run. Runtime **not re-probed**.

## §1 documents read

Root `README.md`/`CHANGELOG.md`; `lat.md/enterprise-economics.md` (incl. #Final energy settlement guards, #Upkeep insurance and lending, #Diversified enterprises), `events-markets.md` (#Events), `scoring.md`, `machinery-labor.md` (#Automation and energy entities). §1-named `agent-readiness.md`/`remediation-state.md`/`code-quality-improvements.md`/`navigation.md` absent under `lat.md/` (glob); `lat locate` found no sections, direct reads used.

## Chain traced (source-verified)

`TOOL_REGISTRY` (`registry.ts:584-650`) → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` (:745-764) → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` (`dispatcher.ts:967`) → `diversification.ts#settlePowerExportTool/#powerExportLienBlock` → `power-system.ts#settlePowerExport/#powerExportQuoteCents/#creditPowerExportMeter` → ledger; outage: `events.ts` trigger → `reportGridOutage/#reportStormGridOutage` → Night `automation.ts:807 advancePowerNight`; lien: `finance-credit.ts#pledge_collateral/#pay_off_lien/#release_lien` → `lender.ts#lienSaleGuard/#recordCollateralPledge/#recordLienRelease` → NAV `scoring.ts#computeNav/#forcedLiquidationNav` (lien-agnostic; recovery via `terminalSettlementPayout`).

## Symbol checks (grep src)

| Symbol | Owner | Status |
|---|---|---|
| `diversificationToolEntries`, `powerExportLienBlock`, `settlePowerExportTool` | `tools/registry/diversification.ts:83,100,149` | exist, shared by both export names |
| `lienSaleGuard`, `recordCollateralPledge`, `recordLienRelease`, `hasLienPayoff` | `engine/lender.ts:815,640,767,692` | exist |
| `settlePowerExport`, `powerExportQuoteCents`, `creditPowerExportMeter` | `engine/power-system.ts:598,575,503` | exist |
| `reportGridOutage`, `advancePowerNight`, `generatorUsable`, `powerAvailable` | `power-system.ts:227,342,132,215` | exist |
| `GENERATOR_REGISTRATION_KW/FUEL_L` | `power-system.ts:98-99` | exist; consumed `infrastructure.ts:177-178` |
| `settleEnergyContracts` | `diversified-enterprises.ts:765` | exist; credits meter :891-894 (F104-02) |
| `computeNav`, `FORCED_LIQUIDATION_HAIRCUTS` | `scoring.ts:782,803` | exist |

## Claims register

- Source-verified: meter accrual/settlement guards, outage windows and Night carry, generator burn/posting, lien gate on both names, payoff→release sequence, NAV single-count of energy structure, cause normalization, notice-id sequencing.
- Committed-artifact: none bearing on profitability. Runtime-probed: none.
