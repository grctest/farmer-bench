# Stage 4 — Sale gate (contract review)

Claim class: source-verified.

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `contractReviewBlock` (`consultation.ts:1284-1306`) + `contractReviewFor:1250-1276` (latest resolved contract consult, verdict+stale) |
| Reachable | Partial | Consumers: `sell_forage` (`markets.ts:616-628`), `sell_product` (`:830-841`), finished-good helper (`:161`), `sell_direct` channel path (`market-channels.ts:439-451`). **`sell_spot` has no call** (grep in `markets-tool-sell-spot.ts`: no matches) — main spot rail bypasses gate (F111-03) |
| Executed | Partial | Block returns `{code: CONTRACT_REVIEW_REQUIRED|CONSULT_STALE, enablingTool:'manage_consultation'}` before settlement on gated rails |
| Effective | **Fail as mandatory gate** | `contractReviewFor` undefined → block null (`:1289-1290`): no review ⇒ sale proceeds. Gate only punishes having a stale/blocked review. Prompt stage-4 requirement ("blocks until a fresh review exists") is not implemented |
| Observable/recoverable | Pass | Block payload names `manage_consultation`; rebooking + 6-day lawyer lag produces fresh verdict replacing `latest` |
| Settled/durable | Pass | Verdict derived from persisted record at sale time; no sale ledger write on block (callers return before posting) |
| Repeatable/economical | Perverse | Buying review: blocked verdict blocks; then expiry flips to stale-block — sales frozen until a *passing* fresh review arrives, while never-consulted agent sells freely on same rails |

## Trace

Lawyer consult (contract topic, 30,000¢/6d per tool description) → Night reply stamps `contractReview` verdict → sale handlers (above) call `contractReviewBlock(state)` → block/allow → settlement. `sell_spot` trace: signal/standing/lien gates present, contract-review absent.
