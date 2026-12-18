# Stage 8 - Cancellation, penalties and failure modes

**Gate (Observable and recoverable):** cancelling or lapsing has a non-destructive outcome; rejection codes are specific and recoverable; no path charges the fee while dropping the forecast; guards leave cash and NAV intact.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Insufficient cash | `INSUFFICIENT_FUNDS` with `requiredCents`, `publishedCostCents`, `enablingTool: borrow_operating_line`; no charge (`src/farmbench/tools/registry/info-advice.ts:488-498`) | source-verified |
| Wrong phase | `get_advice` is `phase: '*'`, so advice itself has no phase lock; work-order gates return their own codes with enabling tools (`registry.ts` phase check at `src/farmbench/runner/dispatcher.ts:1178-1192`) | source-verified |
| Stale forecast | `STALE_ADVICE` with `expiresAt` and `enablingTool: get_advice` (`info-advice.ts:291-302`); `adviceSaleDecision` returns `STALE_ADVICE` for delivered signals (`src/farmbench/engine/market-advice.ts:504-506`) | source-verified |
| Duplicate subscription/read | `ALREADY_ACTIVE` (`src/farmbench/tools/registry/info-economy.ts:522-527`) and `DUPLICATE_ADVICE_REQUEST` (`info-advice.ts:481-487`) | source-verified |
| Unknown id / invalid topic / unknown crop | `UNKNOWN_ID` with available source list (`:440-445`), `INVALID_TOPIC` with supported list (`:347-360`), `UNKNOWN_CROP` with available crops (`:460-472`) | source-verified |
| No charge without forecast | The handler computes the ledger and all persisted arrays in one returned replacement state; a rejected branch returns the unchanged `state` (`info-advice.ts:291-510`); dispatcher commits only after validation (`dispatcher.ts:1346-1381`) | source-verified |
| Rejection codes are registered | `DUPLICATE_ADVICE_REQUEST` and `INVALID_TOPIC` are in the canonical tool-code set (`lat.md/tool-domains.md:37`, committed-artifact) | committed-artifact |
| Lapse is non-destructive | Expired subscriptions are pruned by `pruneExpiredSubscriptions`, and `get_advice` publishes `expiredSubscriptionIds` + `inactiveOfferId` + `enablingTool: subscribe` (`info-advice.ts:408-431`, `info-subscriptions.ts:142-147`) | source-verified |
| **No explicit cancel action** | There is no `unsubscribe`/`cancel_subscription` tool; `subscribe` has no `action=cancel` branch (`info-economy.ts:466-582`). Cancellation is lapse-only | source-verified |
| Guard-path cash/NAV integrity | Every rejection returns the input `state` unchanged; `postLedgerEntry` rejects unbalanced postings (`src/farmbench/engine/ledger.ts:150-191`) | source-verified |

## Trace

- **Public tool/action and exact schema:** `get_advice` (`adviceReadId`/`read_id`/`signalRef` in closed schema), `subscribe`, `get_subscriptions`.
- **Registration/availability predicate:** as stage 1/5.
- **Handler:** `infoAdviceToolEntries[0].invoke` rejection branches and `subscribe`.
- **Engine mutation:** none on rejection; one atomic replacement state on success.
- **Scheduler/Night caller:** n/a for rejection.
- **Persisted state and invariants:** no partially charged state can be committed because the handler only returns a fully assembled state.
- **Observation/alert:** enabling tools and expired-subscription notices on both `get_advice` and observation.
- **Ledger/NAV settlement:** cash/NAV untouched on all guard paths.
- **Exact source symbols:** `INSUFFICIENT_FUNDS`, `STALE_ADVICE`, `DUPLICATE_ADVICE_REQUEST`, `ALREADY_ACTIVE`, `UNKNOWN_ID`, `pruneExpiredSubscriptions`, `postLedgerEntry`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** All advertised rejection codes are specific, non-destructive and carry enabling tools, and no path charges while dropping the forecast. The only gap is that a subscription can only lapse, never be explicitly cancelled; the prompt asks for a defined cancellation outcome, so this is recorded as PW-M3.
