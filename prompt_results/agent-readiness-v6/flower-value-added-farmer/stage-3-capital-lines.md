# 97 Stage 3 — Capital lines

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `build_processing_line` (`registry/value-added-processing.ts:75-93`, phase `M/A/E`), `build_postharvest_line` (`registry/crop-animal-expansion.ts:74-100`); both in `TOOL_REGISTRY` once |
| Reachable | Pass | No domain prerequisite beyond phase; cash gate in engine |
| Executed | Pass | `buildProcessingLine` rejects repeat kind `ALREADY_INSTALLED` **before** posting, caps at `MAX_PROCESSING_LINES=6`, checks cash (:548-559); `buildPostharvestLine` mirrors (`postharvest.ts:356-364`, cap 8) |
| Effective | Pass | Capital posts `equipment`/`cash`; a NAV-bearing structure is appended with `resaleValueCents = capitalCents` (`value-added-processing.ts:578-585`; postharvest :400-410) |
| Observable | Partial | Line ids returned (`VAL-<kind>-<year>-<day>-<n>`, :560); postharvest status discloses remaining capacity, value-added status does not (VA-10) |
| Settled/durable | Pass | Ledger balanced via `postLedgerEntry`; `assertValueAddedState` caps/validates (`invariants-extra.ts:907-941`) |
| Repeatable | Pass | Second *different* kind allowed; same kind refused without posting |

Capital (bouquet 1,800,000c; wreath 1,500,000c; dried 1,200,000c — `PROCESSING_LINES:156-194`) is the persona's up-front NAV/cash sink; see stage 8 for recovery arithmetic.
