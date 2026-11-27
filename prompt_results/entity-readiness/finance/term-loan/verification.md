# Verification — `term loan`

## Evidence classes

- **source-verified** — read directly from current `src/` in this audit.
- **committed-artifact** — dated root README/CHANGELOG statement, not runtime proof.
- **runtime-probed** — none (no dispatcher probe, `bun test`, check chain, or live provider; no operator authorization).
- **historical** — prior audit/design claims, not used to establish status.

## Declared frame

seed `1` (declared only), ruleset `standard`, shipped opening finance state, 365 days / 1,460 ticks. No probe executed.

## Symbol status

| Prompt-cited symbol | Status | Evidence |
|---|---|---|
| `issueTermLoan` | present | `engine/finance.ts:370-421` |
| `refinance_loan` | present | `tools/registry/finance.ts:437-538` |
| `creditDecision` | present | `engine/credit.ts:215-273` |
| `LENDER_COVENANTS` / `COVENANT_CHECK_DAY` / thresholds | present | `engine/lender.ts:66-88` |
| `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` | present | `engine/lender.ts:661-691` |
| `COUNTERPARTY`, `reputationPriceMultiplier`, `reputationTermsMultiplier`, `reputationServiceFeeMultiplier`, `recordDefaultReputation` | present | `engine/reputation.ts:18-42,106-126,255-266` |
| `reputationTermsMultiplier` wired to term rate | **absent** | no caller in `credit.ts`/`lending-night.ts` — TL-02 |
| `get_credit_status` / finance tools | present | `tools/registry/finance.ts:924-1023`, `tools/registry/finance-credit.ts:141-480` |
| `runTick` / `postLedgerEntry` / `computeNav` / `assertStateInvariants` | present | cited in stage files |
| `scoreEventResponse` payout | advisory-only per prompt guardrail; not treated as payout | `engine/events.ts` |

## Cross-checks performed

Read relevant lat.md design docs and root README/CHANGELOG; traced registry → schemas → availability → dispatcher validation → handlers → engine → Night composer → observation → ledger/NAV → invariants; searched callers of every named helper; confirmed caller rate/prime ignored in `request_credit`, covenant/lien constants match prompt, and `issueTermLoan` duplicate guard exists (while refinance bypasses it — TL-06).

## Not done

No runtime calls, tick advances, seed playthrough, tests, full check chain, live provider, or writes outside this output folder.
