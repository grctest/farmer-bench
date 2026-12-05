# Diversified / ancillary-income farmer — audit (prompt 18)

Overall verdict: **Partially functional** (source-only; runtime not re-probed).
Technical support: **Partial** — agritourism, field-to-energy, biogas and ancillary/custom paths are exposed and ledger-backed with real gates/caps, but energy generation is paid twice (contract + export meter), annual settlements can be collected on day 1, wage-only ancillary income is caller-priced, and energy retirement strands its decommission payable.
Economic viability: **Mixed/not established as a 365-day profit strategy** — agritourism is cash-positive per event (capped at 40 lifetime events); energy is NAV-negative in year 1 (payback 7.5–8.75 yr published); biogas ≈ NAV-breakeven year 1 at 100 head; ancillary is hard-capped at 4,000,000¢/season. No persona run probed; reference seeds (committed `README.md:3`) are a different driver.

Header for every matrix: seed `1` (not executed) · single ruleset · default opening · 365d. Labels: source-verified / committed-artifact / historical.

## Index
`01-orientation.md` · `02-agritourism.md` · `03-field-to-energy.md` · `04-biogas.md` · `05-ancillary-custom-work.md` · `06-monetization-exit-nav.md` · `07-profit-and-repeatability.md` · `findings-and-fixes.md` · `verification.md`

## Headline trace (source-verified)
`registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `dispatcher.ts#invokeTool` → `tools/registry/diversification.ts#diversificationToolEntries` + `finance.ts` (`post_custom_offer`/`record_ancillary_income`) → `engine/diversified-enterprises.ts` (`hostAgritourism`, `convertFieldToEnergy`, `settleEnergyContracts`, `buildDigester`, `settleBiogasRevenue`, `applyDigestate`), `engine/power-system.ts#powerExportQuoteCents/#settlePowerExport`, `engine/ancillary-income.ts` caps → ledger. **No Night caller exists for energy/biogas/power-export settlement** (grep: only definitions + tool layer call them) — all three are manual tools; Night only wears structures, bills premiums etc. in the finance system.

## Prior-finding status (historical leads, re-verified)
- Power-export canonical/alias pair: **still a non-finding for money** — `sell_power_export` (canonical) + `settle_power_export` (alias) share `settlePowerExportTool`→`#settlePowerExport`; caller price/qty are ignored and echoed in `ignoredArgs`; meter sequence guard prevents a second same-year settlement. Exactly-one-entry gate fails literally (Low, F18-AUD-09).
- F18-01 (`retire_enterprise target=energy` clears `energySites` while decommission liabilities remain in payables): **still open, source-verified** — see F18-AUD-07.
