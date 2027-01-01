# Testing prompt: The partial-delivery farmer

Audit of `prompts/testing_prompts/19-partial-delivery-farmer.md` against the current source tree and a fixed-seed (`--seed 1`) dispatcher probe. Re-derived 2026-12-29; implementation status updated 2026-12-31.

## Overall verdict

**PASS (2026-12-31)** — the original 2026-12-29 audit FAIL is resolved. Every blacklist gate on the livestock-product, live-head, cull, auction, processor and spot-quote outlets is implemented and verified, and `spotQuoteForLot`/logistics now price through the single `getBuyerStanding` accessor. See [Implementation status](findings-and-fixes.md#implementation-status). No claim below is a follow-up or deferred state.

| Check | Verdict | Evidence |
|---|---|---|
| 1. Fractional head | **PASS** — every handler rejects a fractional head with `VALIDATION_ERROR`; `removeHeadAndValue` throws `RangeError` on a fractional input; no state change | `runtime-probed` |
| 2. Value conservation | **PASS** — every accepted partial delivery conserved `valueRemoved + remaining === starting` exactly; reverse directions round-trip exactly | `runtime-probed` + `source-verified` |
| 3. Blacklist before quote | **PASS** — `sell_spot`, `sell_direct`, `send_to_processing`, `sell_product` (product and processor pickup), `manage_livestock action=sell`, `manage_livestock action=auction`, `manage_livestock action=processor_delivery`, `cull_livestock` and `get_spot_quote` all refuse a blacklisted buyer with `BUYER_SUSPENDED` before quoting/settling | `tests/unit/partial-delivery-blacklist.test.ts` |
| 4. Single accessor | **PASS** — `getBuyerStanding` is the single authority, neutral at score 50; `spotQuoteForLot` and elevator logistics settlement now apply `standing.priceMultiplier` (delivery standing + regulator compliance) and `get_spot_quote` matches `sell_spot` | `tests/unit/partial-delivery-blacklist.test.ts` |
| 5. Session recovery | **PASS** — a rejected call leaves the state hash and invariants unchanged and the next valid call succeeds with a balanced ledger; the 3-strike lock clears at the next phase | `runtime-probed` |

## Evidence classes

- `source-verified` — read from the current `src/` and `lat.md/` files.
- `runtime-probed` — reproduced against the local dispatcher with `--seed 1`; no live model provider was invoked.
- `doc` — stated by the cited `lat.md` document.

## Report contents

- [verification.md](verification.md) — probe commands, source anchors, evidence table
- [01-fractional-head.md](01-fractional-head.md)
- [02-value-conservation.md](02-value-conservation.md)
- [03-blacklist-before-quote.md](03-blacklist-before-quote.md)
- [04-invariants-and-session-recovery.md](04-invariants-and-session-recovery.md)
- [05-single-accessor.md](05-single-accessor.md)
- [06-path-sell-spot-and-processing.md](06-path-sell-spot-and-processing.md)
- [07-path-sell-product.md](07-path-sell-product.md)
- [08-path-live-head.md](08-path-live-head.md)
- [09-path-quote.md](09-path-quote.md)
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes

## Method

- Seed fixed to `1`; opening state is `H-001` (layer, 60 head, 48000 cents book value).
- Probes run through `createRun` + `createSession` + `invokeTool` from `src/farmbench/runner/dispatcher.ts`, so the dispatcher's validation, idempotency, `assertStateInvariants` and `assertLedgerBalanced` paths all execute.
- Blacklist scenarios were created by patching the run's persisted `extendedSystems.marketSalePaths.blacklistedBuyers` or `reputation.counterparties[*].score` in the probe harness only; no source, catalog, config or golden file was modified.
- Where a path has no natural inventory lot, an isolated, traceable probe lot was injected into the probe state (e.g. `L-CORN-PROBE`, `L-EGG-PROBE` with `origin.herdId: 'H-001'`).
