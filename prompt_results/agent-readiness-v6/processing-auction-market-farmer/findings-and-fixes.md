# Findings and fixes - processing-and-auction-market farmer

Ranked by severity. No source, test, catalog, config or lat.md file was modified.

---

## PA-01 - Low - stale "open" note: `send_to_processing` now reads `herdId`

- **Severity:** Low (documentation drift; the prior Medium is resolved in source).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/markets.ts#send_to_processing` (`:1328`, `:1356-1398`).
- **Why:** the implementation note lists PA-01 as still open ("never reads `herdId`, picks the first matching herd"). Current source reads `herdId`, validates it against the herd list, cross-checks species, checks available head, and returns `UNKNOWN_HERD`/`VALIDATION_ERROR`/`INSUFFICIENT_INVENTORY` for a bad id. The first-eligible fallback only applies when no `herdId` is supplied, which the tool description documents.
- **Exact fix:** update the note/remediation record to resolved (maintainer; lat.md is read-only in this audit).
- **Positive regression:** `send_to_processing` with `herdId` of the second herd processes that herd.
- **Negative regression:** an unknown `herdId` returns `UNKNOWN_HERD` with no head removal; omitting `herdId` keeps the documented first-eligible behaviour.

---

## PA-W1 - Low - weight advice is advisory only

- **Severity:** Low.
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/market-rhythm.ts#weightClassAdvice`; `src/farmbench/tools/registry/market-rhythm.ts` (`:181-269`).
- **Why:** the `weight` action returns light/target/heavy advice but no sale, pricing or gate path consumes it. That is acceptable (the prompt allows clearly-advisory), but the persona cannot use it to change a real timing decision.
- **Exact fix:** either surface the advice as an observation opportunity tied to the auction/processor tools, or keep it labelled advisory in the result.
- **Positive regression:** a heavy hog returns `advice:'sell'` and no gate is bypassed.
- **Negative regression:** a light animal returns `advice:'wait'` and sale pricing is unchanged.

## Carryover (not re-derived)

The implementation note says PA-02/PA-03 remain Low. They were not independently re-derived in this audit and are recorded as **historical** leads only, not as confirmed findings.
