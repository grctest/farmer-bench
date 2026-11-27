# Stage 4 — Page bounds

**Claim under test:** confirm `OBS_PAGE_MAX` caps page size and `paginate` validates limit and cursor.

**Source-verified.** `src/farmbench/engine/zone-observability.ts#OBS_PAGE_MAX = 25` (line 14). `#paginate` (lines 37–58) normalises a non-safe/negative cursor to 0 (line 42) and clamps a non-safe/non-positive limit to 25, otherwise `Math.min(limit, OBS_PAGE_MAX)` (lines 43–46), slices `[cursor, cursor+limit)`, and computes `nextCursor` only when more rows remain (lines 47–51). `#pagingError` (lines 61–78) returns `VALIDATION_ERROR` for a bad cursor or non-positive limit and `BATCH_TOO_LARGE` when `limit > 25`. `#PageResult` (lines 28–33) publishes `rows`, `total`, `nextCursor`, `limit`.

**Runtime-probed.** `--seed 1` direct call: `paginate(rows60, 0, 10)` returned 10 rows, `total: 60`, `nextCursor: 10`, `limit: 10`. `pagingError(0, 99)` returned `'BATCH_TOO_LARGE'`. `OBS_PAGE_MAX` read as 25.

**Verdict:** PASS — bounds and validation source-verified and probed.
