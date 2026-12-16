# Stage 5: Clawback and NAV

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `cancel_ecosystem_enrollment` posts a clawback; `get_ecosystem_markets` publishes NAV and pending clawback | `programs.ts:1692-1790`; `advanced-systems.ts:292-320` |
| Reachable | Record must exist; program must resolve | `programs.ts:1701-1718` |
| Executed | Clawback computed by `ecosystemPermanenceClawback`, posted to `fines` with cash/payable split | `programs.ts:1720-1784` |
| Effective | 2× paid on permanence breach, declared percentage on reversal | `ecosystem-markets.ts:833-872` |
| Observable | Pending clawback preview and status NAV | `ecosystem-markets.ts:887-898`; `advanced-systems.ts:311-316` |
| Settled | Ledger posting once per cancel; second cancel `ALREADY_SETTLED` | `programs.ts:1707-1709`, `:1747` |
| Repeatable | Years-held count is day-adjusted | `ecosystem-markets.ts:877-884` |

## Trace and notes

- **F-06 (Medium):** `permanenceYears` on a record is `min(program.permanence_years, contractYears)` (`ecosystem-markets.ts:189`), so the one-season contract sets permanence to 1 year and the 10-year carbon permanence never binds; after one year the 2× clawback cannot trigger.
- **F-07 (Medium):** NAV subtracts the registry fee a second time (`ecosystem-markets.ts:820-830`) even though the fee was already expensed to `professional_fees` and reduced cash at enrollment (`advanced-systems.ts:2079-2098`). NAV also reprices with the current catalog price while a verified record settles at its stored quote when no program is passed (`ecosystem-markets.ts:380-391`), so the NAV figure can differ from the eventual cash.
- The fallback NAV path in `defaultEcosystemCreditsCents` tests the legacy note instead of the typed settlement marker (`scoring.ts:284-299`), so a record settled by the Night hook with a non-matching note could be counted again.
- Clawback is real cash/payable, capped by cash with the remainder in `accounts_payable` (`programs.ts:1741-1775`).

Findings: F-06, F-07.
