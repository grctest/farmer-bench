# Findings and fixes - `neighbour-creek`, cedar creek water body

## NCR-A1 - Water-body standing has no direct price channel (Low)

- Evidence: The creek is excluded from `TRADE_COUNTERPARTY_KINDS` (`src/farmbench/engine/community.ts:99-102`), so standing only moves through complaints; that is coherent but means 'price/terms' consequences are indirect.
- Fix: Document the indirect path (or add a stewardship standing premium if intended).
- Positive regression: Status explains how creek standing changes outcomes.
- Negative regression: No trade with a water body is offered.
