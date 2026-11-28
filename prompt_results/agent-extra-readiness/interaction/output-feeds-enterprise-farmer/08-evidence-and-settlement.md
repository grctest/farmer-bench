# Stage 8 — Evidence and settlement

**Status: WORKS.** Settlement is real and the mint-once contract is observable.
*Evidence: runtime-probed + source-verified.*

Seed-1 probes: a second process pass on the same source returned `DUPLICATE_BATCH`
(runtime-probed); inventory consumption removes the lot at full quantity and throws on
over-consumption (source-verified); `Observation.lineage` publishes source→output pairs
once a batch exists (source-verified). Labour/energy and cash/crop-sales postings are real
ledger entries, not notices (`value-added-processing.ts`, market-sale paths).

An agent can reconcile cash and inventory to prove consume-once/settle-once. The only
residual risks are the typed-error gap (stage 5) and the advisory-only energy framing
(stage 4), neither of which breaks mint-once.
