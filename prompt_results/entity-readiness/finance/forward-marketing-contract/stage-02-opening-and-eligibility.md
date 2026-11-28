# Stage 02 — Opening and eligibility

Verify engine-set price, unique ids and non-posting rejection at signing. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Sign tool | markets.ts:435-445 engine sets price; caller price keys rejected | source-verified | caller-proof |
| Record | unique contract id with delivery/payment dates | source-verified | unique |
| Rejection | ineligible crop or cash returns specific code; no posting | source-verified | non-destructive |

## End-to-end trace

- **Exposed**: `sign_forward_contract`
- **Reachable**: eligibility + capacity
- **Executed**: handler mutates `state.market.contracts`
- **Effective**: contract persisted at engine price
- **Observable**: read tool lists it
- **Settled / durable**: fee ledger entry once
- **Repeatable**: new id per contract

## Verdict

Fully functional. Finding: none.
