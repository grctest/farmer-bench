# Stage 8 — Cancellation, penalties and failure modes

**Gate verdict:** Observable + recoverable = partial. **Stage: partially functional** (rejections are specific and non-destructive; no cancellation seam exists because there is no held service beyond a prepaid year).

## Question

Is cancelling/lapsing defined and non-destructive, and are rejection codes (insufficient cash, wrong phase, stale forecast, duplicate subscription) specific and recoverable? Does any path charge while dropping the forecast?

## Evidence matrix

| Claim | Status | Source symbols (file:line) | Evidence class |
|---|---|---|---|
| Duplicate subscription rejection | Holds — `ALREADY_ACTIVE` before debit | `info-economy.ts:436-448` | source-verified |
| Insufficient cash rejection | Holds — `INSUFFICIENT_FUNDS` with required/published cost, no mutation | `info-advice.ts:119-128`; `info-economy.ts:456-465` | source-verified |
| Wrong phase rejection | Holds generically — night mutations rejected `PHASE_NOT_ALLOWED` for non-`get_` tools; `get_advice` is allowed as `get_` | `dispatcher.ts:1014-1035` | source-verified |
| Stale forecast rejection | **Absent** — no stale code or expiry check | `info-advice.ts` (grep: no stale code); `tool-codes.ts` | source-verified |
| Cancellation / lapse | No `cancel_subscription` tool; expiry is passive via `infoNotExpired` (non-destructive) | `info-subscriptions.ts#activeSubscriptions:122-136`; grep registration | source-verified |
| Charge while dropping forecast | Fee posts and returns a scalar observation; if the caller drops `data`, the spend is sunk but state is consistent | `info-advice.ts:205-272` | source-verified |
| Guards leave cash/NAV intact | Holds — all guards return before `payCash`/`postLedgerEntry` | `info-advice.ts:107-141,205-252`; `info-economy.ts:425-465` | source-verified |

## End-to-end trace

| Step | Detail | Symbol / location | Class |
|---|---|---|---|
| Public tool / schema | `subscribe`, `get_advice`; no cancel action | `info-economy.ts:405-412`; `info-advice.ts:48` | source-verified |
| Registration / availability | Phase `*`; no cancellation registration found | `registry.ts:113-193` | source-verified |
| Handler | `UNKNOWN_ID`, `INSUFFICIENT_FUNDS`, `NO_OPERATOR`, `ALREADY_ACTIVE`, `LIMIT_REACHED` | `info-advice.ts:104-141`; `info-economy.ts:421-468` | source-verified |
| Engine mutation | None on rejection; ledger unchanged | `info-advice.ts:107-141` | source-verified |
| Scheduler / Night caller | None | — | source-verified |
| Persisted state / invariants | Rejections return original `state`; cash/ledger invariant preserved | `info-advice.ts:107-128`; `invariants.ts:698-709` | source-verified |
| Observation / alert | Error codes carry `requiredCents`, `publishedCostCents`, `available` lists | `info-advice.ts:110,123-126`; `info-economy.ts:428-430` | source-verified |
| Ledger / NAV settlement | No posting on failure path | `info-advice.ts:107-141` | source-verified |

## Findings

- **PWS-02 (High)**: no stale-forecast rejection code or freshness gate.
- **PWS-16 (Low)**: paid `get_` mutation is name-classified read-only, so failures do not accumulate 3-strike lock and night phase allows the call.
- No cancellation-path defect: lapse is passive and non-destructive (verified neutral).

Runtime: **not re-probed**; rejection branches established by direct handler reads.
