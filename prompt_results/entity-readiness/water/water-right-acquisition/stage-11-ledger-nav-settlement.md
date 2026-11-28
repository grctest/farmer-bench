# Stage 11 — Ledger, NAV and settlement

**Gate bottom line:** PASS with one silent no-op

one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `irrigate_field`, `winterise_irrigation`, `manage_water_ops`, `buy_water_right`, `repair_burst_pipe`.
- **Reachable** — All charges are state-derived; caller tariffs are ignored and echoed in `ignoredArgs`.
- **Executed** — `applyIrrigateCompletion` posts one energy entry from the persisted tariff, consumes pumped ML and writes soil water; a denied irrigation posts no cash.
- **Effective** — `scoring.ts#waterRightCapitalCents:242,590` counts right capital once; no double count was found.
- **Observable** — Burst, capacity-clamp and over-allocation notices are durable.
- **Settled** — One posting per completion. The expired/missing-right branch returns state unchanged with no notice — WF-03.
- **Repeatable** — Same-id rights replace; no duplicate NAV; no dispatcher season was run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Single energy posting from persisted tariff | `water-rights.ts:1220-1247; ledger.ts#postLedgerEntry` | source-verified | PASS |
| Water-right capital in NAV once | `scoring.ts:242,590` | source-verified | PASS (previously fixed) |
| Expired-right completion is a silent no-op | `water-rights.ts:1110-1117` | source-verified | FAIL — WF-03 |

## Findings raised in this stage

- **WF-03 (Medium)** — expired-right completion silently no-ops. See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-08 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
