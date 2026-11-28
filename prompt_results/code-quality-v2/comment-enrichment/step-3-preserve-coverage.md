# Step 3 — Preserve coverage

Coverage was measured, not assumed: 11,251 JSDoc blocks remain across 618 source files, and the aggregate comment block count has grown since the prior audit (consistent with the 1,085 name-restatement ceiling). [runtime-probed]

No comment is proposed for deletion. All five concrete rewrites in [step-2-enrich-in-place.md](step-2-enrich-in-place.md) are in-place expansions of the existing block; the `// @lat:` lines on `ERROR_CODES` (`errors.ts:14-17`), `CANONICAL_TOOL_ERROR_CODES` (`tool-codes.ts:25-30`), `CANONICAL_SYSTEM_ORDER` (`tick.ts:18-25`), `Money` (`money.ts:8-13`), `createFinanceSystem` (`finance-system.ts:81-88`) and `buildObservation` (`observe.ts:2369-2376`) are preserved verbatim. [source-verified]

`CONTRIBUTING.md:36` ("enrich, never delete") is the governing rule; the comment-only refactor does not change any compiled output. [committed-artifact]
