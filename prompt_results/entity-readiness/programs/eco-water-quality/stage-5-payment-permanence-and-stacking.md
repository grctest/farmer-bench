# Stage 5: Payment, permanence and stacking

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `settle_ecosystem_credits`, `cancel_ecosystem_enrollment`, Night expiry | `advanced-systems.ts:2206`; `programs.ts:1692`; `ecosystem-markets.ts:723` |
| Reachable | Verified, unsettled record with resolvable program | `advanced-systems.ts:2223-2243` |
| Executed | One ledger entry per record via `ecosystem:<recordId>` once key | `advanced-systems.ts:2248-2265` |
| Effective | Price from catalog, paid in `lb-N-reduced`; clawback posts to `fines` | `ecosystem-markets.ts:810-818`; `programs.ts:1720-1784` |
| Observable | Settlement notice and marker; pending clawback preview | `ecosystem-markets.ts:398-408`, `:887-898` |
| Settled | Marker + once key; clawback cash/payable split | same |
| Repeatable | Second settle `ALREADY_SETTLED` | `advanced-systems.ts:2226-2227` |

## Trace and notes

- **F-05 (High):** settlement is keyed per record, not per field-year (`ecosystemSettlementOnceKey`, `ecosystem-markets.ts:418-422`); `ecosystemStackingConflict` matches `startedYearIndex`, not the verified year (`:288-299`), so two records started in different years can be paid for the same acre-year. The prompt's EW-01.
- **F-06 (High/Medium):** permanence is diluted by `min(program.permanence_years, contractYears)` (`:189`); the season tool makes it 1 year, so the 3-year term and 2× clawback rarely bind. The prompt's EW-02 consequence.
- Stacking: `ecosystemStackingConflict` blocks a second *active* record on the same field started in the same year, but overlapping records from adjacent years are not blocked, and certification programs are outside it.
- **F-07 (Medium):** NAV subtracts the already-paid registry fee again (`ecosystemNavCents`, `:821-830`) and can price at the catalog rate while settlement may use the stored quote (`:380-391`); the scoring fallback tests the legacy note rather than the typed marker (`scoring.ts:284-299`).

Findings: F-05, F-06, F-07.
