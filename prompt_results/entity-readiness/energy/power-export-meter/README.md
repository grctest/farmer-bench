# Power export meter - individual-entity readiness audit

**Entity:** the grid-export meter as financial state (`extendedSystems.power`), fed by solar/wind settlement.
**Prompt:** `prompts/plan-prompt/energy-04-power-export-meter.md`
**Repo:** `/workspace/farmer-bench` (TypeScript under `src/farmbench`).
**Evidence base:** current source, `lat.md/` design docs, committed tests as artifacts. No runtime probe was authorised or performed; runtime behaviour is "not re-probed".

**Persona record (declared, not executed):** seed `export-audit-0`, ruleset `standard`, opening scenario `standard` with one converted solar site, horizon 365 days plus a second year. The agent reads the meter, checks the 50% share and 8c/kWh price, settles once through `sell_power_export`/`settle_power_export` and verifies the receivable and observation. Recorded for reproducibility only.

## Overall verdict

**Partially functional.**

The meter is real financial state: only the energy settlement credits it, only the export tools settle it, the price comes from the engine tariff (default 8c/kWh), the once key is ledger truth, the grid-down path refuses without touching cash or the meter, and the lien gate applies. It is not fully functional because the receivable is not priced into NAV, there is no settlement prompt or deadline, and the quote is published as payable even while the grid is down.

- **Technical support:** **Partially functional.** Crediting, pricing, once-only posting and the outage gate hold; the receivable lifecycle and NAV inclusion are incomplete.
- **Economic viability:** N/A as an entity - the meter has no capital cost. The cash it releases is `meterKwh x tariff`; at 8c/kWh a 10,000 kWh balance is 80,000c. Arithmetic only.

## Severity counts

**Critical 0 / High 0 / Medium 2 / Low 4** (6 findings; see `findings-and-fixes.md`).

## Stage matrix

| # | Stage | Verdict | Evidence class |
|---|---|---|---|
| 1 | Identity and metering authority | Fully functional | source-verified |
| 2 | Meter crediting from upstream site | Fully functional | source-verified |
| 3 | Quote and price authority | Fully functional | source-verified |
| 4 | Settlement and once-only posting | Fully functional | source-verified |
| 5 | Enabling tools and phase gates | Fully functional | source-verified |
| 6 | Outage and grid interaction | Fully functional | source-verified |
| 7 | Observation and alerts | Partially functional | source-verified |
| 8 | Failure modes and recovery | Fully functional | source-verified |
| 9 | Profit, invariants and repeatability | Partially functional | source-verified |

## Findings (summary)

1. **EN-PE-01 (Medium)** - the export receivable (`exportMeterKwh x tariff`) is not priced into NAV: `computeNav` has no bucket for the meter, so an unsettled balance is worth zero at scoring even though it is guaranteed cash when the grid returns.
2. **EN-PE-02 (Medium)** - nothing prompts settlement: no Night caller, no deadline/alert, and the balance can stand for a whole run; `settlementDueDay` is a label with no enforcement.
3. **EN-PE-03 (Low)** - `powerExportQuoteCents` publishes `creditCents` while the grid is down, but `settlePowerExport` refuses it; `get_power_status` shows the quote without marking it unsettleable.
4. **EN-PE-04 (Low)** - the canonical and alias tools return different codes for the same empty-meter state (`NO_POWER_EXPORT` vs `NOTHING_TO_SETTLE`), and the canonical code does not name the meter as empty.
5. **EN-PE-05 (Low)** - `get_power_status` reports `lastExportDay` but not `lastExportYearIndex`, so a year-boundary history read is ambiguous; it also advertises the alias rather than the canonical tool.
6. **EN-PE-06 (Low)** - `catalogPowerPrices` accepts a catalog that no production caller supplies, so the "catalog-backed" tariff is always the two defaults; the meter's tariff cannot diverge from 8c today, which also means the below/above-floor price counterfactual can only be exercised by an engine caller.

Re-derived as **resolved**: double-credit, grid-down export and lien-release gates hold in current source; caller kWh/price are echoed and the quote reads the state meter.

## Files

- `README.md`
- `stage-01-identity-and-metering-authority.md` ... `stage-09-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
