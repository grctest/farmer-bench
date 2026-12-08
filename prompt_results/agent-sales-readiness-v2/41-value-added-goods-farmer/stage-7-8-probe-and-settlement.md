# Stages 7-8: Probe and Settlement/evidence

## Stage 7 — Probe

| Field | Trace |
|---|---|
| Public tool/action & schema | Intended: `sell_product` on an in-date lot and on an expired lot under a fixed seed; compare cash and inventory. |
| Registration / availability | n/a |
| Handler | n/a |
| Engine mutation | n/a |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | Expected: in-date sale increases cash and reduces the lot; expired sale returns `EXPIRED_PRODUCT` with both unchanged. |
| Observation/alert | n/a |
| Ledger/NAV settlement | n/a |
| Source symbol | tools/registry/markets.ts:203 |
| Evidence class | **Not run** |

The audit brief explicitly de-authorizes a dispatcher probe and no harness was run. This stage is `not re-probed`. Source reading cannot prove the dispatcher accepts the call, only that the branch exists and is wired.

## Stage 8 — Settlement and evidence

| Field | Trace |
|---|---|
| Public tool/action & schema | Full loop: `build_processing_line` → `process_value_added_batch` → `sell_product`. |
| Registration / availability | All three registered; `sell_product` unlocks through the value-added predicate (tools/registry.ts:751-770). |
| Handler | As in stages 2-4. |
| Engine mutation | Capital and transformation costs post to the ledger; sale posts cash. |
| Scheduler/Night caller | Spoilage on Night (engine/labor-system.ts:500); processing receivable is not relevant here (finished goods settle synchronously). |
| Persisted state & invariants | Ledger balanced at each posting; cash mirror read from the ledger. |
| Observation/alert | Status tool + spoilage/pending alerts. |
| Ledger/NAV settlement | Real postings. 365-day terminal value not re-probed. |
| Source symbol | tools/registry/markets.ts:853; engine/value-added-processing.ts:619 |
| Evidence class | source-verified for wiring; **committed-artifact** for the design claim ([[lat.md/crop-operations]], [[lat.md/marketing-channels]]); runtime outcome not re-probed |

Conclusion: the mechanic is not cosmetic at the code level (cash/crop-sales entries and inventory consumption are real), but a fixed-seed 365-day economic result cannot be asserted in this audit. The shortest safe probe, if the operator authorizes one, is: seed 42, build `canning`, harvest produce, process, sell in date; then hold a batch past shelf life and attempt the sale. Enhancement pass note: sell the canning batch through `sell_product`, not the `sell_direct` redirect, because `sell_direct` cannot settle a finished good without an injected processed market quote (F41-3).
