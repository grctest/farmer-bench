# 51.1 Orientation — functional reads, two readout inconsistencies

| Tool/schema | Registration/phase | Handler | Mutation | Night caller | Persisted | Observation | Ledger/NAV | File:symbol | Gate |
|---|---|---|---|---|---|---|---|---|---|
| `get_tax_status` `*` | observe order 76 | inline | none | n/a | reads ledger+basis | `stateDerivedTaxPosition` | none | `tools/registry/observe.ts:1730-1744`; `tax.ts:318` | ✓ read |
| `get_tax_forms` `*` (+ what-if `assetClass/assetCostCents/expensingLimitCents/rateBps`) | finance-filings order 24.5 | inline | none | n/a | reads | form + schedule + quarterly | none | `finance-filings.ts:82-202` | ~ see below |
| `get_upcoming_obligations` `*` | finance `:940` | obligations aggregator | none | fed by Night obligation items | payables | horizon-sorted wall | none (read) | `finance/obligations-night.ts#upcomingObligationItems` (lat finance.md:47) | ✓ |
| `get_finance`, `get_nav_breakdown` `*` | finance/observe groups | finance readers | none | n/a | ledger balances | cash/NAV | NAV via `scoring.ts:782 computeNav` | registry groups | ✓ |

Common position authority: `measuredTaxIncomeCents` (ledger income accounts, max with patronage helper, `tax.ts:87-105`) → `taxElectionState:122` → `stateDerivedTaxPosition:318-336`. Observation alerts reuse it (`observe-alerts.ts:838`, `observe-views.ts:3975`) ✓ same position.

Inconsistencies (Findings F-TAX-03/04):
- `get_tax_forms` what-if: `validation.election` uses caller `assetClass` for the depreciation *schedule* (`finance-filings.ts:116-138`), but `form = stateDerivedTaxPosition(state)` (`:126`) uses recorded/default (`machinery`) class — a what-if life change does not move `form.depreciationCents`. Two depreciation numbers in one response can disagree.
- `get_tax_status` honours caller `rateBps` (`observe.ts:1737-1741`); filing fixes 2000 bps (`tax.ts:320` default, handler uses position due). Advisory-only mismatch, Low.
- `prepaidInputCapCents(incomeCents)` (`tax.ts:148`) passes *income* where `calibrated-finance.ts:466-473` documents 50% of *non-prepaid deductible expenses* — cap in readouts is 50% of income (F-TAX-05, Medium).

Gate: Exposed ✓ Reachable ✓ Executed ✓ Effective ~ Observable ~ Settled n/a Repeatable ✓.
