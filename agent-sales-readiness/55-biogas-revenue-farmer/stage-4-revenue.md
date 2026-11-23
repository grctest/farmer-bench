# Stage 4 — Revenue

The central sale question: does `settleBiogasRevenue` actually put money into the farm, and is the payment flat? **Yes to both.** A successful settlement posts a real balanced ledger entry debiting cash and crediting other income for exactly 400,000 cents, recomputes `finance.cashCents` from that ledger, and stamps `lastSettledYearIndex` so the same contract cannot pay twice in one year. The value lands in cash (and therefore NAV), not in receivables, and there is no grade, premium, haircut or buyer-standing path — consistent with a flat contracted payment but narrower than the general sale machinery.

## What works

- `settleBiogasRevenue` (`src/farmbench/engine/diversified-enterprises.ts:749-801`) rejects with `PRECONDITION_FAILED` + `enablingTool: 'build_digester'` when no digester exists (`:753-761`) and with `ALREADY_SETTLED` when `lastSettledYearIndex === clock.yearIndex` (`:762-764`). `tests/unit/engine/diversified-enterprises.test.ts:87-90` asserts both the successful settle and the second-settle rejection.
- The payment is a real ledger mutation: `postLedgerEntry(..., 'Biogas contract settlement', [{ cash debit, other_income credit }])` at `:765-781`, followed by `finance.cashCents: accountBalanceCents(ledger, 'cash')` at `:788-791`. `result.revenueCents` is the flat `digester.annualRevenueCents` (`:784`). [[lat.md/enterprise-economics#Diversified enterprises]]
- The once-per-year stamp is written into state (`:792-798`), so repeated tool calls in the same `yearIndex` cannot mint a second payment. The handler is reached through `settle_biogas_revenue` (`src/farmbench/tools/registry/diversification.ts:169-192`) → `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:168`) → dispatcher commit at `src/farmbench/runner/dispatcher.ts:1308,1368`.
- Cash is a scored NAV bucket: `collectRawSums` uses `state.finance.cashCents` at `src/farmbench/engine/scoring.ts:372`, so the 400,000-cent payment directly raises terminal NAV by 400,000 cents. [[lat.md/events-markets#Markets and prices]] for how other sales settle.
- The tool returns a caller-visible `revenueCents` in its `data` (`diversification.ts:183-187`), so the agent can reconcile the cash movement.

## What is broken or missing for an AI agent

- **The payout is flat and herd-independent.** The amount is the build-time literal 400,000 cents (`diversified-enterprises.ts:708`) posted verbatim at `:771-779`; no herd size, manure volume, power state or digestate return modifies it. There is no price discovery or quote.
- **No receivables leg.** Unlike forward/contract sales that collect through `settleDueCollections` and `BUYER_DEFAULT_HAIRCUT_PCT` ([[lat.md/marketing-channels#Forward contracts and collections]]), biogas pays immediately into cash only. `pricers.accountBalance(state, 'receivables')` at `scoring.ts:357-359` never sees a biogas item, so the agent cannot observe a pending-contract receivable before settlement.
- **No buyer standing or reputation effect.** The settlement does not call `adjustNeighbourStanding` (used by `hostAgritourism` at `:356-361`) or any `reputationPriceMultiplier` path (`src/farmbench/engine/market-sale-paths.ts:2,123-136`). A biogas contract does not build or damage buyer reputation, so the persona's "buyer standing" settlement channel stays untouched.
- **Settlement is entirely manual.** No nightly/tick system calls `settleBiogasRevenue`; its only callers are the tool handler and the unit test. An agent that never issues the tool forfeits the year's payment, and nothing in `buildObservation` emits a "biogas revenue due" deadline or alert.

## How to fix

- Emit a `biogasRevenueDue` opportunity/alert from `buildObservation` when a digester exists and `lastSettledYearIndex !== clock.yearIndex`, with `enablingTool: 'settle_biogas_revenue'`, so an agent does not silently miss the only payment.
- If the design intends a contracted receivable, post a `receivables` debit at contract start and collect it here, routing through `settleDueCollections` so buyer-default haircuts and standing apply; otherwise document that biogas is a cash-only flat contract in [[lat.md/enterprise-economics]].
- Return `herdHead` and `feedstockKg` alongside `revenueCents` in settlement data so the flat payout is auditable against the gate.

## Evidence

Source-verified: `diversified-enterprises.ts:708,749-801`; `diversification.ts:169-192`; `registry.ts:168`; `dispatcher.ts:1308,1368`; `scoring.ts:357-359,372`; `market-sale-paths.ts:2,123-136`; `tests/unit/engine/diversified-enterprises.test.ts:87-90`; [[lat.md/marketing-channels#Forward contracts and collections]]. The seed-1 probe reproduced `cashCents: 10469484` at terminal NAV but contains no biogas settlement, so flat cash posting is source- and unit-test-verified rather than probe-observed.
