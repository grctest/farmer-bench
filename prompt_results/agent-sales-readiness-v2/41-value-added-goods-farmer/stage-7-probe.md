# Stage 7 — Probe (in-date vs expired, seed 1)

**Probe intent.** Sell an in-date and an expired lot under `--seed 1`; compare cash and inventory.

**Observed this run (runtime-probed).** `get_value_added_status` returned the nine published line profiles and empty `lines`/`batches`/`finishedLots`, confirming no finished lot exists in a fresh seed-1 session. `sell_product` is dispatcher-reachable. A full in-date/expired cash-delta comparison therefore needs an in-season `build_processing_line` → `process_value_added_batch` sequence and is **source-verified** rather than observed here: the price post is at `markets.ts:125,181-189`; the expired branch is at `markets.ts:144-148` (`EXPIRED_PRODUCT` for batch spoilage) and the graded branch at `value-added-processing.ts:332-340`.

**Resolved.** The prior EIO-blocked probe is gone; runtime works. The remaining gap is committed scenario coverage, not runtime availability.

**Fix.** Add the two-lot probe to the reference scenario (stage 8) and assert zero cash delta on the expired lot.

Grounding: `lat.md/testing-readiness.md`, `lat.md/agent-readiness.md`, `lat.md/compliance-trade.md`.
