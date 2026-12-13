# Findings and fixes

Severity-ranked. Every finding cites a file/symbol pair with its live-caller chain. Runtime probes were not run in this batch (see [verification.md](verification.md)).

## Summary

| ID | Severity | Finding |
| --- | --- | --- |
| F1 | Low | `MAX_COVERAGE_COLS` is a dead constant and its doc contradicts the source |
| F2 | Low | `coverageGridForOrder` returns a reasonless null; one fallback path stays silent |
| F3 | Low | The fallback note does not discriminate the cap or state the permille |

Counts: Critical 0, High 0, Medium 0, Low 3.

---

## F1 - `MAX_COVERAGE_COLS` has no caller and conflicting docs (Low)

**Evidence.** `MAX_COVERAGE_COLS = Math.floor(Math.sqrt(WORK_ORDER_MASK_CELL_CAP))` = 316 (`src/farmbench/engine/scheduler/work-orders.ts:896-898`). Grep over `src` finds no use beyond its definition. `lat.md/scheduler.md:33` says `coverageGridForOrder` returns null when "columns exceed `MAX_COVERAGE_COLS` = 100,000", but `coverageGridForOrder` (`work-orders.ts:936-972`) never checks columns, and the source value is 316. `lat.md/spatial-internals.md:59` correctly says it "remains a legacy-tolerant constant but no longer constrains run coordinates".

**Impact.** Documentation drift and a misleading constant; no behaviour change (cell-cap already bounds the grid).

**Fix.** Delete the constant or document it as deprecated in `scheduler.md`, and correct the `100,000` claim.

## F2 - Reasonless null leaves a silent fallback path (Low)

**Evidence.** `coverageGridForOrder` returns bare `null` for over-cap cells, unsupported `cellM` or invalid geometry (`work-orders.ts:943-971`). `advanceWorkOrder` re-derives the reason from `order.acres / cellM²` in the else branch (`:1286-1298`) and only notes `unsupported cellM` or `N cells over cap`; if the null came from geometry (`useFieldGeometry`, `:1238-1245`) while area-based cells are under the cap, no note is emitted and the order silently switches to permille bands.

**Impact.** The agent can be on the fallback path with no notice, and the note reason can disagree with the actual cause.

**Fix.** Return a discriminated result (`{ ok: true, grid } | { ok: false, reason }`) and forward the reason to `noteMaskFallback` at the single null-handling site.

## F3 - Fallback note is cap-agnostic and permille-less (Low)

**Evidence.** `WORK_ORDER_MASK_FALLBACK_NOTE` (`work-orders.ts:899-901`) is identical for the run-cap (`:1280-1282`), cell-cap (`:1295-1297`) and mask/acres-mismatch (`:1272-1278`) paths; `noteMaskFallback` appends only `orderId (reason)` (`:908-914`). The permille bands produced by `permilleBandsForProgress` (`:1121-1133`) are not included.

**Impact.** An agent matching the published constant cannot tell which cap fired or what the resolution-independent encoding is; only free-form reason text distinguishes them.

**Fix.** Append the cap kind and the resulting maximum permille to the message (keeping the constant as a stable prefix).
