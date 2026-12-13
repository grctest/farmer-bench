# Collateral lien sale guard farmer - agentic readiness audit (re-run)

Fresh audit of the current source for one narrow lens: **pledged assets cannot be sold and
covenant remedies change cash rather than only emitting notices**. Prompt:
`prompts/extra-prompts/integrity/14-collateral-lien-sale-guard-farmer.md`. Output:
`prompt_results/agent-extra-readiness/integrity/collateral-lien-sale-guard/`.
Source-only audit: no dispatcher probe or season was run (runtime not re-probed).

## Verdict

**Pass on the core mechanism with coverage gaps.** `lienSaleGuard` is a hard refusal at ~20
sale outlets and `checkLenderCovenants` runs on live state every Night from day 306, debits the
waiver fee through a balanced ledger posting and a cash sync, and persists a spread step-up
the next interest accrual applies. Gaps: one product sale checks the wrong id, pledgeable
collateral is narrower than the tool promises and the borrowing base, the covenant marker is
armed by refused attempts, stale lien-lock status, machinery-only capex, and a 275-day unpaid
breach window. See `findings-and-fixes.md` (0 Critical, 0 High, 2 Medium, 4 Low).

## Technical result

- Guard: `src/farmbench/engine/lender.ts#lienSaleGuard` (`lender.ts:846-853`) with live callers
  in `engine/market-system.ts:1562`, `engine/marketing-contracts.ts:1168`,
  `engine/perennial-blocks.ts:1192`, `1367`, `tools/registry/markets.ts:201`, `752`, `992`,
  `machinery.ts:1506`, `machinery-auction.ts:183`, `415`, `leases.ts:1077`,
  `diversification.ts:88`, `manure.ts:90`.
- Pledge/release pair: `pledge_collateral` (`tools/registry/finance-credit.ts:778`),
  `pay_off_lien` (`:995`), `release_lien` (`:895`); `recordLienRelease` requires pledge and
  payoff (`lender.ts:798-816`).
- Covenant check: `engine/lender.ts#checkLenderCovenants` (`:1069-1147`) from
  `engine/finance/lending-night.ts:168` with `computeNav` of live state; remedy
  `#covenantRemedy` (`:541-560`) posts `professional_fees` debit / `cash` credit via
  `postLedgerEntry` (`lender.ts:1113-1126`) and syncs `finance.cashCents`
  (`:1131-1136`); the step-up is read by the next interest accrual
  (`lending-night.ts:74-88`).

## Economic result

The lien guard protects the lender's security and the covenant fee is a real cash cost
(25,000 cents per breach), so this lens does change an agent's economics. No season was
re-run, so no profitability claim is made.

## Evidence and method

- Evidence classes: source-verified (file:line), committed-artifact (docs/tests).
- No dispatcher probe was authorized. Fixed setup if run later: seed 1, pledge a receipted lot,
  attempt its sale, breach a covenant at day 306 and read the cash delta.
- Design docs read: `lat.md/finance.md`, `lat.md/land-water.md`, `lat.md/marketing-channels.md`,
  plus root `README.md`.

## Document index

| Stage | Doc |
|---|---|
| 1 Orientation, 2 Pledge | [01-orientation-and-pledge.md](01-orientation-and-pledge.md) |
| 3 Sale probe, 4 Lien guard | [02-sale-probe-and-lien-guard.md](02-sale-probe-and-lien-guard.md) |
| 5 Covenant check, 6 Remedy probe, 7 Settlement | [03-covenant-check-and-remedy.md](03-covenant-check-and-remedy.md) |
| 8 Evidence and settlement | [04-settlement-and-evidence.md](04-settlement-and-evidence.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | [verification.md](verification.md) |
