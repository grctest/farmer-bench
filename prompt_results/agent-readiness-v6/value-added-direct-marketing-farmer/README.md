# Value-added processing + direct-marketing farmer — agent-readiness v6 audit (re-run)

## Verdict

**Overall verdict: Partially functional. Processing, isolation and direct sale are wired; the specialty outlet still lacks the spoilage block. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.

## Audit basis (recorded persona parameters)

- Source-only re-derivation from direct reads of `src/` and `lat.md/` at current HEAD `b170effb` (2026-11-28); prior folder authored at `b22a8a34`. Every finding/status re-opened at current HEAD.
- Seed `3`; ruleset `standard`; opening `default crop farm`; horizon `365 days (yearIndex 0)` — recorded parameters only; no season executed.
- No `bun test`, full check chain, live model, or dispatcher probe. Runtime behavior **not re-probed**.

## Evidence classes

**source-verified** = direct current-source reads. **committed-artifact** = `lat.md`/CHANGELOG/catalogs (dated). **runtime-probed** = none. **historical** = earlier audit folders (leads only).

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Orientation | Exposed/reachable | source-verified | none |
| 2. Raw supply | Grow/harvest/collect live | source-verified | none |
| 3. Capital | Catalog-validated, NAV-bearing lines | source-verified | none |
| 4. Processing | Draw/yield/capacity/bounded batches live | source-verified | none |
| 5. Shelf life | One-time Night haircut live; alert post-expiry | source-verified | F10-03 |
| 6. Marketing | Spoiled `processed_*` settles via specialty outlet | source-verified | F10-01, F10-02 |
| 7. Profit | Settlement live; payback unproven, spoiled revenue leak | source-verified | F10-01 |

## Open findings

- **F10-01 (High)** — specialty outlet omits the `batch.spoiled` → `EXPIRED_PRODUCT` guard present at the other two outlets.
- **F10-02 (Medium)** — authoritative `finishedGoodSaleGate` has no spoilage clause; enforcement is duplicated in handlers. (New `gradedLotSaleGate` covers graded crop lots only, not `processed_*`.)
- **F10-03 (Low)** — `valueAddedAlerts` fires only after spoilage with no pre-expiry deadline/enabling tool.

## Now-fixed / resolved since prior audit (source-verified)

- `record_isolation` has a live writer at `src/farmbench/tools/registry/markets-specialty.ts:726` — prior "no writer" item resolved.
- `processValueAddedBatch` rejects a second batch from the same source lineage (`:602-605`, `DUPLICATE_BATCH`) — prior mint path closed.
- Shelf-life write-down posts a cash-neutral losses/inventory entry (`advanceProcessingNight:860-879`) so NAV reconciles.

Full traces: `stage-1-orientation.md` … `stage-7-profit.md`, `findings-and-fixes.md`, `verification.md`.

## Renewal (current source, 2026-11-30)

**Core gaps:** 3 open findings — F10-01 High; F10-02 Medium; F10-03 Low. Prior isolation/duplicate/write-down items resolved; FinishedGoodSaleBlockWithSpoilage exists but the specialty path checks only finishedGoodSaleGate.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
