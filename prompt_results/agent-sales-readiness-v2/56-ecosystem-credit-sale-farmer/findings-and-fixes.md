# Findings and fixes - ecosystem credit sale

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair and caller chain. No runtime probe was executed; probe convention `--seed 1`.

## Medium

### F56-1 - Manual and Night settlement price the same credits differently
- Manual: `src/farmbench/tools/registry/advanced-systems.ts:2244` uses `ecosystemSettlementCents(record, program)` -> current `program.credit_price_cents` (`ecosystem-markets.ts:380-391`, `:810-818`).
- Auto: `ecosystem-markets.ts#expireEcosystemRecordsForState` (`:747`) uses `ecosystemSettlementCents(record)` -> `record.settlementQuoteCents` fixed at verification (`:455-458`).
- Both share the once key `ecosystem:<id>` (`:418`) and marker (`:398`), so only the amount differs, not whether it is paid.
- Fix: pick one authority (recorded quote or live programme price) in `ecosystemSettlementCents` and use it in both paths.

### F56-2 - Expiry settles without the permanence clawback
- `expireEcosystemRecordsForState` (`:723-807`) pays verified records at expiry regardless of `permanenceYears`, while `ecosystemPermanenceClawback` (`:833-872`) would claw back twice the payment on an early cancel through `programs.ts:1721-1804`.
- Fix: apply the clawback before auto-settlement (or leave early-expired records unpaid for the cancel path), and prune terminal records.

## Low

### F56-3 - Record readout omits the settlement quote and credit price
- `advanced-systems.ts` ecosystem readout (~300-330) shows NAV but not `settlementQuoteCents`/`credit_price_cents`, so the agent cannot reconcile NAV (fee-adjusted) to the payment.
- Fix: publish both fields.

## Passing checks (no finding)

- Evidence gates issuance (`verifyEcosystemCreditsFromState`, `ecosystem-markets.ts:557`; tool `advanced-systems.ts:2170`).
- Manual and auto paths cannot double-pay (shared marker + once key, `:364-422`).
- Clawback posts cash/payable and standing (`programs.ts:1741-1804`).
- NAV bucket consumes the credit value once (`scoring.ts:818-820`, `:279-309`; haircut 0.5 on forced basis `:1086`).
- No caller price on settlement; programme price is engine data.
