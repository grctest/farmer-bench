# Verification — `operating line`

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
| `borrowOperatingLine` | present | `engine/finance.ts:232-269` |
| `creditDecision` | present | `engine/credit.ts:215-273` |
| `DEFAULT_PRIME_PCT` | present = 8.0 | `engine/credit.ts:686` |
| `requestEmergencyMicro` / `EMERGENCY_MICRO_LOAN_CAP_CENTS` | present = 500,000 | `engine/finance.ts:623+`; `engine/credit.ts:78,317-337` |
| `request_credit` (finance-credit.ts) | present, engine-derived rate | `tools/registry/finance-credit.ts:141-480` |
| `get_credit_status`, finance tools | present, single registration each | `tools/registry/finance.ts:924-1023` |
| `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` | present | `engine/lender.ts:661-691` |
| `LENDER_COVENANTS` / `COVENANT_CHECK_DAY` / thresholds | present | `engine/lender.ts:66-88` |
| `COUNTERPARTY`, `reputationPriceMultiplier`, `reputationTermsMultiplier`, `reputationServiceFeeMultiplier`, `recordDefaultReputation` | present | `engine/reputation.ts:18-42,106-126,255-266` |
| `reputationTermsMultiplier` wired to credit rate | **absent** | no caller in `credit.ts`/`lending-night.ts` — OL-02 |
| `runTick`/`postLedgerEntry`/`computeNav`/`assertStateInvariants` | present | `engine/tick.ts`; `engine/ledger.ts:141-168`; `engine/scoring.ts`; `engine/state/invariants.ts` |
| `scoreEventResponse` payout | advisory-only per prompt guardrail; not treated as a payout | `engine/events.ts` |

## Cross-checks performed

Read relevant lat.md design docs and root README/CHANGELOG; traced registry → schemas → availability → dispatcher validation → handlers → engine → Night finance composer → observation → ledger/NAV → invariants; searched callers of every named helper; confirmed no duplicate tool registration; confirmed caller rate/prime keys are ignored in `request_credit`; confirmed covenant/lien constants match the prompt.

## Not done

No runtime calls, tick advances, seed playthrough, tests, full check chain, live provider, or writes outside this output folder.
