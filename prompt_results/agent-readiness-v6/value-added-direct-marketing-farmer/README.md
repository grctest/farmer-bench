# Value-added processing + direct-marketing farmer — agent-readiness v6 audit (re-run)

## Verdict

**Partially functional.** Capital, processing, shelf-life write-down, marketing and receivables are exposed and wired. One sale-outlet parity defect lets a spoiled finished good settle through the specialty channel (F10-01); the spoilage gate is duplicated rather than centralized (F10-02), and shelf-life alerts are post-expiry only (F10-03). **Technical support:** partial (1 High, 1 Medium, 1 Low). **Economic viability:** **Not verifiable** — no authorized fixed-seed run or payback evidence.

## Audit basis (recorded persona parameters)

- Source-only re-derivation on 2026-11-28, HEAD `b22a8a34`.
- Seed `3`; ruleset `standard`; opening `default crop farm`; horizon `365 days (yearIndex 0)`.
- No `bun test`, full check chain, live model, or dispatcher probe. Runtime behavior **not re-probed**.

## Evidence classes

**source-verified** = direct current-source reads (all findings). **committed-artifact** = `lat.md`/CHANGELOG/catalogs, dated. **runtime-probed** = none. **historical** = earlier audit folders (leads only).

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Orientation | Exposed, reachable | source-verified | none |
| 2. Raw supply | Grow/harvest/collect paths live | source-verified | none |
| 3. Capital | Lines built with catalog validation, NAV-bearing | source-verified | none |
| 4. Processing | Draw/yield/capacity/bounded batches live | source-verified | none |
| 5. Shelf life | One-time Night haircut live; alerts post-expiry | source-verified | F10-03 |
| 6. Marketing | Spoiled `processed_*` settles via specialty outlet | source-verified | F10-01, F10-02 |
| 7. Profit | Settlement mechanics live; payback unproven | source-verified | F10-01 |

## Now-fixed / resolved since prior audit

- `record_isolation` now has a live writer at `src/farmbench/tools/registry/markets-specialty.ts:726` (source-verified); prior "IP isolation no writer" item resolved.
- `processValueAddedBatch` duplicate guard tightened to one batch per source lineage (commit `d65e9624`, `value-added-processing.ts#processValueAddedBatch:578`) — a recent behavior change, not an open finding.

Full traces: `stage-1-orientation.md` … `stage-7-profit.md`, `findings-and-fixes.md`, `verification.md`.
