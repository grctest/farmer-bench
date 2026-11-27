# The forage-seed-byproduct farmer — agentic readiness audit (v2)

**Verdict: hay and RFV are live; seed/byproduct have no revenue path by design.** `sell_forage` settles tested RFV through the engine quote and debits inventory; seed is buy-only and byproducts are refused at every owned sale path. Defects are an unreported ignored-price argument and RFV evidence that is injected rather than tested in the committed lane.

## Scope and method
## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

Read root README.md and all non-test lat.md/ docs (no plans/, deferred/, lat.md/tests/**, lat.md/.cache/**), then traced every stage and named section-4 symbol to definition and all callers in src/farmbench/. Stale prompt premises are recorded, not repeated as defects.

- `sell_forage` is at `src/farmbench/tools/registry/markets.ts:513`; `FORAGE_STORAGE` at `src/farmbench/engine/forage.ts:101`; `byproductSaleGate` at `src/farmbench/engine/diversified-enterprises.ts:299`.

## Document index
| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Forage forecast, storage bands and grade lots are observable. |
| 2. Storage | [stage-2-storage.md](stage-2-storage.md) | Stored hay lots are real state debited by sale and spoilage. |
| 3. RFV test | [stage-3-rfv-test.md](stage-3-rfv-test.md) | Tested RFV changes the quote through persisted lot state. |
| 4. Forage sale | [stage-4-forage-sale.md](stage-4-forage-sale.md) | Engine quote authoritative; caller price silently ignored. |
| 5. Seed path | [stage-5-seed-path.md](stage-5-seed-path.md) | Seed is buy-only; deposit is cost-only. |
| 6. Byproduct path | [stage-6-byproduct-path.md](stage-6-byproduct-path.md) | No byproduct sale branch exists; non-livestock products are rejected. |
| 7. Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | Hay posts cash; no phantom seed/byproduct revenue. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Committed lens uses injected lot value/grade, not RFV. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked with exact file/symbol fixes. |

## Top findings
- F-01 (Medium): sell_forage silently ignores caller price instead of reporting it
- F-02 (Medium): Committed lens never exercises the RFV test
- F-03 (Info): No seed or byproduct revenue path is correct by design
- F-04 (Low): No runtime probe could be executed
