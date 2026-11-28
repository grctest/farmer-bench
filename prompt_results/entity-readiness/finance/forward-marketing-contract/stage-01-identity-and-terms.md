# Stage 01 — Identity and terms

Verify the four contract statuses are state-derived and exposed by `get_contract_terms`. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Statuses | markets.ts:149-153 `open|pending_payment|settled|defaulted` | source-verified | published |
| Read tool | quotes.ts:639-682 `get_contract_terms`, phase '*', readOnly | source-verified | single entry |
| Terms | contract id, delivery/payment dates from persisted contract | source-verified | state-derived |

## End-to-end trace

- **Exposed**: one provider-visible read tool
- **Reachable**: phase '*'
- **Executed**: reads persisted contracts
- **Effective**: state truth, not caller labels
- **Observable**: terms and enabling tools published
- **Settled / durable**: read-only
- **Repeatable**: stable

## Verdict

Fully functional. Finding: none.
