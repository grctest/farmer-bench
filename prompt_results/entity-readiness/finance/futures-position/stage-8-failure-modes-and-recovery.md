# Stage 8 — Failure modes and recovery

**Stage verdict: Partially functional.** Every enumerated rejection is specific, non-destructive and recoverable without minting cash. The two identity/alias gaps (FUT-04, FUT-05) make some recoveries ambiguous or require a non-obvious argument spelling.

Persona: seed `1`, standard ruleset/scenario, 365-day horizon. All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Enumerated failure | Current result | Non-destructive | Recoverable | Evidence class |
|---|---|---|---|---|
| Insufficient cash at open | `INSUFFICIENT_FUNDS` + `enablingTool: borrow_operating_line`, required cents | Yes — no posting | Yes — borrow then retry | source-verified |
| Ineligible (non-bushel) crop | bushel-only block code + reason, no posting | Yes | Yes — use a bushel crop | source-verified |
| Invalid quantity/side/delivery day | `INVALID_HEDGE` / `VALIDATION_ERROR` with offending field | Yes | Yes — correct arg | source-verified |
| Missed margin-call notice | Night `MARGIN_LIQUIDATION` after 3 nights/year boundary | Yes — balanced payable, no negative cash | Partial — position is gone; cure-by not on deadline wall (FUT-06) | source-verified |
| Covenant breach / blocked sale | `COVENANT_BREACH` alert; `SALE_REQUIRES_LIEN_RELEASE` at lot outlets | Yes | Not applicable to cash-settled futures | source-verified |
| Caller-forged price / premium / rate | ignored price-alias denylist; engine quote always used | Yes | Yes | source-verified |
| Duplicate settlement | position removed before replay; fee once-keyed; dispatcher idempotency | Yes | Yes | source-verified |
| Position id collision after close | two live positions share an id; first match wins (FUT-04) | Yes | **No** for the shadowed position | source-verified |
| Dead crop-id alias | `INVALID_HEDGE: no futures quote available` (FUT-05) | Yes | Yes, but via undocumented `crop` | source-verified |

## Complete trace

| Element | Current source reality |
|---|---|
| Public tool / action / exact schema | `buy_futures`, `close_position`, `deposit_futures_margin` (closed generated schemas, dry-run admitted); `get_futures_positions`, `get_upcoming_obligations` for diagnosis. |
| Registration / availability | Single entries; `deposit_futures_margin` at phase `*` so a call can be cured in any phase; all rejection paths return the unchanged `state`. |
| Handler / validation | `buy_futures` checks crop block, quote, qty, side, notional, cash, delivery day before posting (lines 1151–1229); `close_position` returns `UNKNOWN_POSITION` with the supplied id for a missing position (lines 1311–1316); `depositFuturesMargin` returns `UNKNOWN_POSITION` / `INVALID_DEPOSIT` for a missing id, non-integer/non-positive amount or insufficient cash (lines 1269–1276). |
| Engine mutation on recovery | Curing deposit debits `margin`/credits `cash` and clears only the call fields when equity reaches the standing-aware floor (lines 1294–1319); forced liquidation uses `futuresSettlementEntries` and removes the position (lines 1401–1433). No path credits cash without a matching debit. |
| Scheduler / Night caller | `enforceFuturesMaintenance` re-evaluates each Night; a non-cured call is not destructive until the cure day/year boundary, and the missed-deadline path posts a balanced loss with any excess to `accounts_payable`. |
| Persisted state / invariants | Rejection handlers return the same immutable `state`; `postLedgerEntry` rejects unbalanced or replayed once-keys; no position-id uniqueness guard (FUT-04). |
| Observation / alert | Specific codes with named `enablingTool` on insufficient cash, margin call, liquidation, expiry and unknown position; `noticeEnablingTool` preserves the notice's own tool. |
| Ledger / NAV | Every recovery posting balances; a loss past margin is a payable counted in obligations, so NAV falls once and no cash is minted. |
| Exact symbols | `tools/registry/markets.ts#buy_futures:1147–1291`, `#close_position:1303–1377`, `#deposit_futures_margin:1390–1412`; `market-system.ts#depositFuturesMargin:1248`, `#enforceFuturesMaintenance:1341`, `#futuresSettlementEntries:1180`; `runner/dispatcher.ts#invokeToolCore:1084` (content-addressed idempotency, lines 921–951); `runner/tool-validation.ts#validateToolArgs:252`. |

## Recovery notes

- The dispatch layer normalizes snake/camel aliases (`normalizeToolArgKeys`) and validates against the closed schema before any handler runs; malformed calls return `VALIDATION_ERROR` envelopes.
- Idempotency is content-addressed per session (`session.idempotency`, cleared only at phase transition), and the exchange fee has a stable once-key. Combined with position removal after close/expiry/liquidation, a duplicate settlement cannot post twice.
- `dry_run` is admitted for the `markets` domain, so an agent can preview a futures opening or close without mutating the farm.
- The two real friction points are FUT-04 (a shadowed live position cannot be selected by id after a reuse) and FUT-05 (the conventional crop-id spelling fails at the opening gate). See [findings-and-fixes.md](findings-and-fixes.md).
