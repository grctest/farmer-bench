# Stage 5 — Default memory

**Stage claim:** `recordDefaultReputation` remembers a default across seasons and cannot be cleared by a caller.

**Gate verdict:** **Fully functional** (source-verified). The default hit, counter and reason are persisted on the counterparty record; the only clearing path is a gated, paid, evidence-backed appeal.

## Gate matrix

| Gate | Status | Decisive source evidence |
|---|---|---|
| Exposed | Pass | `recordDefaultReputation` is an engine authority, not a tool; its effects are exposed through `get_reputation` (`community.ts:423-486`), `get_market_standing` (`market-channels.ts:442-461`) and the credit rating read tools. `appeal_contract_default` is the only remediation tool (`market-channels.ts#marketChannelsToolEntries`, order 79). |
| Reachable | Pass | Called from settled loan defaults (`credit.ts#recordLoanDefaultConsequences`, 667-677) and contract defaults (`marketing-contracts.ts:1037, 1407`). Both are Night/settlement paths, not agent labels. |
| Executed | Pass | `recordDefaultReputation` (`reputation.ts#262-274`) calls `adjustReputation` with `-hit` (25 or 30 by loss) and reason `'forward contract defaulted'`; `adjustReputation` increments `defaults` when reason contains `'default'` and stamps clock fields, writing one keyed record (`reputation.ts#232-248`). |
| Effective | Pass | The lowered score flows into `reputationPriceMultiplier`/`reputationTermsMultiplier` (`reputation.ts#103-111`), `getBuyerStanding` (`buyer-standing.ts:158-207`) and the lender rating band (`credit.ts#applyCreditRatingEvent`, 640-657; `recordLoanDefaultConsequences`). A defaulted lender rating is seen by the next `request_credit`. |
| Observable and recoverable | Pass | `reputationReport` publishes `defaults` and `violations` per counterparty (`reputation.ts#460-490`); `get_market_standing` publishes aggregate `defaults`; recovery is `appeal_contract_default` with corroborated evidence, a 25,000c fee, and `restoreDefaultReputation` (+30, clears one default counter — `marketing-contracts.ts#restoreDefaultReputation`, 195-219). |
| Settled and durable | Pass | Stored on `state.reputation.counterparties[id]`, alongside `programsState.applications` `buyer_default:` markers and the credit-rating marker; `assertReputation` (`invariants-community.ts#200`) and `assertStandingReloadRoundTrip` (`invariants-standing-reload.ts#22-97`) validate. |
| Repeatable and economical | Pass | Every default writes exactly once per settled event; the appeal is once per granted case with a fee and evidence; `restoreDefaultReputation` refuses to raise a record with zero defaults (`marketing-contracts.ts:200-203`), so a caller cannot mint reputation. |

## Evidence matrix

| Claim | Source symbol | Evidence class | Note |
|---|---|---|---|
| Default writer is live | `reputation.ts#recordDefaultReputation` (262-274) | source-verified | Resolved item confirmed at current symbol owner. |
| Default severity derives from loss | `reputation.ts:267-273` | source-verified | `lostCents > 100_000 ? 30 : 25`. |
| Default counter and reason are persisted | `reputation.ts#adjustReputation` (232-248) | source-verified | `defaults + (reason.includes('default') ? 1 : 0)`. |
| Credit default also lowers the rating band | `credit.ts#recordLoanDefaultConsequences` (667-677), `#applyCreditRatingEvent` (640-657) | source-verified | Changed file per prompt note; live. |
| Contract defaults write the same authority | `marketing-contracts.ts:1037, 1407` | source-verified | `recordDefaultReputation(next, contract.buyer, ...)`. |
| No caller-clear tool | `market-channels.ts#appeal_contract_default` (286-307) + `marketing-contracts.ts#restoreDefaultReputation` (200-203) | source-verified | Requires persisted blacklist membership, corroborated evidence, fee, and an existing default record. |
| Snapshot durability | `invariants-standing-reload.ts#22-97`, `state/invariants.ts#194-195` | source-verified | Keys and scores compared before/after canonical write/parse. |
| Second-season carryover | `persistence/persisted-json.ts#parsePersistedState`, `scenario.ts#buildStartingState:811-815` | source-verified | Fresh opening is neutral; resumed/reloaded run reuses persisted scores (no separate "next season reset" of reputation). |

## Complete trace

1. **Public tool/action + schema.** No `record_default` tool exists — by design. The agent sees defaults through `get_reputation`/`get_market_standing` and clears them only through `appeal_contract_default` (`buyer`, `evidence`/`evidenceType`/`notes`/`reason`, 25,000c). Loan defaults are reached through the credit tools and Night settlement.
2. **Registration and availability.** `appeal_contract_default` and `get_market_standing` registered in `market-channels.ts#marketChannelsToolEntries` (265-462); admitted via `TOOL_REGISTRY`/`providerVisibleTools`/`availableToolsForState` as in stages 1–4.
3. **Handler.** `credit.ts#recordLoanDefaultConsequences` → `applyCreditRatingEvent(state, 'defaulted_loan')` then `recordDefaultReputation(...)` with `LENDER_REPUTATION_KEY` default (`credit.ts:74`). `marketing-contracts.ts#settleDueForwardContracts` calls `recordDefaultReputation` after haircut/write-off (1037) and after a contract default outcome (1407).
4. **Engine mutation.** One replace-state per default: `reputation.counterparties[id] = {score, defaults+1, violations, lastUpdateYearIndex, lastUpdateDay, lastReason}`. Credit adds a `CREDIT_RATING_PREFIX` application marker. Appeal replaces `blacklistedBuyers`, `counterpartyStanding`, applications, ledger, cash, notices, and reputation.
5. **Scheduler/Night caller.** `settleDueForwardContracts` and `settleDueCollections` run on the Night finance pass (called from the finance-system/lending-night pipeline); `recordLoanDefaultConsequences` is invoked from the credit settlement path. No separate agent-triggered default writer.
6. **Persisted state and invariants.** As in stage 4, plus `CREDIT_RATING_PREFIX` / `buyer_default:` markers in `programsState.applications`; validated by `assertReputation`, `assertStandingReloadRoundTrip`, credit invariants.
7. **Observation or alert.** `reputationReport` (`defaults` count), `get_market_standing` (`defaults`), `observe-alerts.ts:3259-3260` (default alert names standing read + appeal).
8. **Ledger/NAV settlement.** Haircut/write-off postings (`marketing-contracts.ts:1012-1035, 1015-1022`) reduce cash/receivables; the default itself is a book-quality/haircut effect, not a separate NAV bucket. Appeal fee posts `marketing`/`cash` (`market-channels.ts:339-355`).
9. **Exact source symbols.** `reputation.ts#{recordDefaultReputation, adjustReputation, LENDER_REPUTATION_KEY, reputationReport}`; `credit.ts#{recordLoanDefaultConsequences, applyCreditRatingEvent}`; `marketing-contracts.ts#{recordDefaultReputation call sites, restoreDefaultReputation, appealEvidenceSatisfied}`; `market-channels.ts#appeal_contract_default`; `invariants-standing-reload.ts#assertStandingReloadRoundTrip`.

**Secondary observation (not re-ranked):** the two contract-default writers pass the raw `contract.buyer` id to `recordDefaultReputation` (`marketing-contracts.ts:1037, 1407`) rather than `standingKeyForBuyer(state, contract.buyer)`; reader/writer key bifocation is a historical lead (prior F3) outside the two designated open items. Tracked in `verification.md#Secondary source-verified observations`.

**Evidence class:** source-verified; no runtime probe.
