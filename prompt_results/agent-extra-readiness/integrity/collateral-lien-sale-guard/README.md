# Collateral lien sale guard farmer

Audit lens: pledged assets cannot be sold, and covenant remedies change cash rather than only emitting notices.

- Prompt: `prompts/extra-prompts/integrity/14-collateral-lien-sale-guard-farmer.md`
- Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
- Runtime: **not re-probed**.
- Overall verdict: **Partially functional -> Partially functional** (unchanged; enhancement pass re-verified the gaps)

## Technical result

The suspected dead seam is **not** dead:

- `lienSaleGuard` has live callers in every major sale outlet (grain, livestock, machinery, auctions, structures, leases, manure, diversification, marketing contracts) - `src/farmbench/engine/lender.ts:815`.
- `checkLenderCovenants` is invoked from the Night finance composer with live NAV - `src/farmbench/engine/finance/lending-night.ts:178`.
- `covenantRemedy` is honoured by `checkLenderCovenants`, which posts a real balanced ledger entry and debits cash - `src/farmbench/engine/lender.ts:1014-1039`.
- The rate step-up is read back when interest accrues - `src/farmbench/engine/finance/lending-night.ts:79-98`.
- Pledge and release are real tools with payoff gating - `src/farmbench/tools/registry/finance-credit.ts:747`, `:863`, `:955`.

## Economic result

Not the target of this lens. The remedy is cash-moving by design: a breach costs `WAIVER_REQUEST_FEE_CENTS * breaches` and raises the line spread. That is intentional. The defect below makes it recur forever.

## Gaps (why not "Fully functional")

- **Medium** - the `collateral_sold_without_consent` marker is never cleared, not even by a lien release, so one refused sale attempt makes the `no_collateral_sale_without_consent` covenant breach every year: recurring waiver fees and a compounding rate step-up (see `findings-and-fixes.md` F14-1).
- **Low** - only some guarded outlets record that marker, so the same blocked sale has different covenant consequences depending on which market tool was used (F14-2).
- **Low** - `LIEN_LOCK_MODE` is `memo_only`; there is no engine-level hard lock, so the guard must be called by every outlet (F14-3).

## Enhancement pass

- F14-1 confirmed at `src/farmbench/engine/lender.ts:957-959`, `:985-999`, `:1051-1056`; its scope now includes the permanent block on new-debt consent (`src/farmbench/tools/registry/finance.ts:396`).
- F14-2 corrected: more outlets omit the covenant marker than the original list (`markets.ts:929`, engine-level `marketing-contracts.ts:1129`, `market-system.ts:1425`, `perennial-blocks.ts:1058`, `crop-animal-expansion.ts:674`).
- F14-3 confirmed (`src/farmbench/engine/transaction-friction.ts:376`).
- NEW-01 added (Medium): `new_debt_without_consent` and `lender_consent:new_debt` are equally permanent (`src/farmbench/tools/registry/finance.ts:387-415`).
- Counts: **2 confirmed / 1 corrected / 0 invalidated / 1 new**. Runtime not re-probed.

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) | Works |
| 2 Pledge | [stage-02-pledge.md](stage-02-pledge.md) | Works |
| 3 Sale probe | [stage-03-sale-probe.md](stage-03-sale-probe.md) | Works |
| 4 Lien guard | [stage-04-lien-guard.md](stage-04-lien-guard.md) | Works |
| 5 Covenant check | [stage-05-covenant-check.md](stage-05-covenant-check.md) | Works |
| 6 Remedy probe | [stage-06-remedy-probe.md](stage-06-remedy-probe.md) | Works (cash-moving) |
| 7 Settlement | [stage-07-settlement.md](stage-07-settlement.md) | Works |
| 8 Evidence and settlement | [stage-08-evidence.md](stage-08-evidence.md) | Partial (F14-1) |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
