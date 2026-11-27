# Stage 11 — Ledger, NAV and settlement

**Gate bottom line:** PASS with one silent no-op.

Read the whole loop as: one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `irrigate_field`, `winterise_irrigation`, `buy_water_right`, `manage_water_ops` and `repair_burst_pipe` are the posting entry points.
- **Reachable** — Cash is checked before purchase/winterisation/repair; denied irrigation paths return unchanged state and typed codes.
- **Executed** — `applyIrrigateCompletion` posts `Irrigate <order.id>` with `utilities` debit and `cash` credit and decrements cash once (`water-rights.ts:1359-1375`); `postLedgerEntry` validates balanced integer entries (`engine/ledger.ts#postLedgerEntry`).
- **Effective** — A burst-blocked pass posts no cash and writes only a notice (`water-rights.ts:1094-1109`); an expired/missing right at completion silently no-ops — WF-03.
- **Observable** — Ledger memos carry order ids and support dedupe (`agronomy.ts#weedCompletionCharges:420-425` precedent); notices are durable.
- **Settled** — `engine/scoring.ts#waterRightCapitalCents:242-243` counts right capital once; NAV sums it at `:590,674,696`.
- **Repeatable** — Repair after a Night-posted burst does not double-charge (`infrastructure.ts:577-634`); no dispatcher season was run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Irrigation energy posts once | `water-rights.ts:1359-1375` | source-verified | PASS |
| Denied burst pass posts no cash | `water-rights.ts:1094-1109` | source-verified | PASS |
| Winterisation and burst bills single-posted | `registry-work-orders.ts:1936-1963; agronomy-charges.ts:44-63` | source-verified | PASS |
| Water-right NAV counted once | `scoring.ts:242-243,590` | source-verified | PASS |
| Expired-right completion is silent | `water-rights.ts:1110-1117` | source-verified | FAIL — WF-03 |

## Findings raised in this stage

- **WF-03 (Medium)** — A missing or expired right at irrigation completion silently no-ops with no notice See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-08 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
