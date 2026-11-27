# Stage 8 — Settlement and evidence

Intent: a fixed-seed 365-day year must show real cash/receivable/NAV/standing from a florist contract (`lat.md/validity-evidence#Baselines`, `lat.md/validity#Exploits, metamorphic, and counterfactual`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1` and `... --driver scripted_farm_year --seed 1`, five attempts each. **Fixed seed:** 1. **Observed ledger delta:** none observable — each attempt aborted before dispatch with injected `EIO` on a CLI command module. No runtime ledger number is claimed.

**Source symbols inspected:** `claimPayable` path (`markets-specialty.ts:1348-1410`), `postLedgerEntry` at `:1130+` (insurance analogue) and the specialty cash writer in `markets-specialty.ts` settlement, `COUNTERFACTUAL_LENSES` (`runner/lifecycle-drivers-environmental.ts:1524-1535`), `proxyLens` (`:1453-1456`), `FLOWER_SALES_LENSES` (`:1464-1521`).

- Code settles cash: `contractSettlementCents`/`identityPreservedSettlementCents` feed the ledger writer in the specialty settlement tool; the premium and shortfall are netted before posting. An inventory debit and buyer-standing update accompany the cash in the tool handlers.
- Evidence is proxy-only: `proxyLens(marketLens('62-flower-specialty-contract-farmer', 'florist contract quote (priced proxy)', 580, 300))` at `lifecycle-drivers-environmental.ts:1489-1496`. `proxyLens` explicitly marks advisory seam with a priced proxy (`:1453-1456`). `lat.md/flowers#Validation and evidence` confirms seven flower proxy lenses for prompts 59–65; no committed artifact exercises a real florist contract settlement.

**Verdict:** `works` in code, `advisory-only` as evidence. This is the blocker to claiming end-to-end readiness (F-04, High).

**Findings:** F-01, F-04.
