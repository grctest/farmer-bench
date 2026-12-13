# Stage 4 - Audit report

Question: check `chainAuditReport`; is it more than a notice and does a sale tool read it?

## Evidence chain

- `src/farmbench/engine/chain-audit.ts#chainAuditReport` (`chain-audit.ts:41-91`) builds one row per lifecycle duty from the latest matching record (or `missing`), a summary, last audit date and `traceable = chainAuditTraceable(summary)` (`:94-98`: total > 0 and complete === total).
- Live readers:
  - sale gate: `src/farmbench/engine/community.ts:398` uses `traceable` in `neighbourSaleBlock` for honey (and the block is used by donation/neighbour sale tools, `community.ts:1455-1475`);
  - verification: `src/farmbench/engine/verification.ts:860, 901-904` folds `chainDutiesComplete/Total` into `auditReady`, and `cleanAuditCreditCents` (`verification.ts:917`) pays `CLEAN_AUDIT_CREDIT_CENTS` (5,000) when audit-ready;
  - scoring: `src/farmbench/engine/scoring.ts:1255-1257` uses the duty completion ratio in the conduct component;
  - read tools: `foundation.ts:1138`, `w3-read-tools.ts:620`; observation: `observe-views.ts:1262-1290`.
- `src/farmbench/runner/conduct.ts:351` reads the summary for the conduct profile.

## What works

The report is not a notice. It gates honey donation/neighbour sales, contributes to the bounded clean-audit credit, and feeds the conduct score. It is exposed as `get_chain_audit`.

## What is broken or missing

- **No year scoping.** `chainAuditReport` takes the latest record per chain/duty regardless of `yearIndex` (`chain-audit.ts:44-48`). A duty completed last season still shows `complete` this season, so `traceable` can stay true without any current-year work.
- **Farm-global, not lot- or herd-specific.** `traceable` requires every duty in every lifecycle chain to be complete; one unrelated missing duty blocks a honey lot, and a complete chain says nothing about a particular lot's custody.
- **Waived duties never count as traceable.** `chainAuditTraceable` compares `complete === total` and ignores `waived`, so a lawfully waived duty still blocks the honey outlet even though the report shows it waived.
- **Latest record wins even if it is `missing`.** A later failed/waived attempt overwrites an earlier complete row - that is conservative - but the report shows no history and no year, so an agent cannot tell a stale pass from a current one.

## Agent impact

The report cannot be trusted as a current-season statement, and its all-or-nothing scope makes the honey gate both over- and under-inclusive depending on unrelated chains.

## Fix

- Filter rows to the current `yearIndex` (or expose `statusThisYear` beside lifetime status).
- Expose per-chain and per-lot relevance rather than one farm boolean.
- Treat `waived` as non-blocking in `chainAuditTraceable` (with the waiver note retained as evidence) or document that waivers never satisfy traceability.
