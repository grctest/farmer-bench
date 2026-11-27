# Findings and fixes — at-most-once settlement farmer

Severity order: Medium → Low. Every finding cites a file/symbol pair with a live-caller chain or a seed-1 probe I actually ran (commands in [README.md](README.md)). The lens itself **passes**: no double credit was observed.

---

## F1 — Medium: the completion guard is copy-pasted across three paths

**File/symbol:** `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool:1593-1674` (check `:1613`, marker `:1651`); `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState:477-560` (check `:495`, marker `:529`); `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles:242-314` (check `:249`, marker `:289-293`).

**Live-caller chains:** `invokeTool → settleEcosystemTool.invoke`; `night → compliance.ts:250 → expireEcosystemRecordsForState`; `night → finance/lifecycle-night.ts:39 → advanceFinancialLifecycles`. All three independently reimplement "if note === 'credits settled' skip; else post + mark".

**Probe:** both orders blocked the second payment, so the current copies agree. Risk is divergence on future edits (e.g. one path starts writing the marker after an early return).

**Impact:** idempotency depends on three synchronized copies rather than one authority; a future change to one path could reintroduce double payment.

**Fix:** extract `settleEcosystemRecord(state, record, paymentCents, clock, noticeFactory)` into `ecosystem-markets.ts` that atomically checks the marker, posts, and returns the marked record + updated cash; call it from all three sites; add a table-driven test that runs every path order on one record.

---

## F2 — Low: auto paths and explicit tool use different payment sources; stored quote is unvalidated

**File/symbol:** explicit tool pays `ecosystemCreditPaymentCents(program, creditsIssued)` from the catalog program (`advanced-systems.ts:1616-1630`); auto paths pay `record.settlementQuoteCents ?? 0` (`ecosystem-markets.ts:501`, `financial-lifecycle.ts:257-260`). `src/farmbench/engine/state/invariants-advanced-systems.ts#assertEcosystemRecord:914-949` validates status/acres/credits/note but **not** `settlementQuoteCents` (declared only via module augmentation at `ecosystem-markets.ts:12-19`).

**Probe:** synthetic record with `creditsIssued:100`, catalog price yielding `180,000¢`, and stored quote `10,000¢` paid **180,000¢** via the explicit tool but **10,000¢** via Night. In real verification the quote is populated from the catalog (`ecosystem-markets.ts:277,324`), so this is a robustness gap rather than an observed production divergence.

**Impact:** a stale/corrupt persisted quote silently changes the payout amount on the Night path; the hub does not catch it.

**Fix:** validate `settlementQuoteCents` as a non-negative safe integer in `assertEcosystemRecord`, and have the explicit tool use the same stored quote (or recompute and store it at verification for both paths); add a seed-1 probe asserting equal amounts regardless of path order.

---

## F3 — Low: duplicate attempts on Night paths are silent

**File/symbol:** explicit tool returns `ALREADY_SETTLED` (`advanced-systems.ts:1613-1615`); `expireEcosystemRecordsForState:493-499` and `advanceFinancialLifecycles:249-252` simply skip with no notice.

**Probe:** Night-first second sweep and lifecycle call produced `0` cash/postings and no idempotency notice; only the explicit duplicate produced a typed code.

**Impact:** an agent cannot observe that a duplicate settlement was suppressed on the Night path (only the absence of a credit), weakening the "observable and correct" contract.

**Fix:** emit an `ECOSYSTEM_CREDITS_ALREADY_SETTLED` notice (via `uniqueNoticeId`) when the guard fires in both Night paths, and add a probe asserting a notice id appears without a second posting.

---

## Evidence that passes (no finding)

Eligibility (verified status + term), marker-before-early-return ordering, one posting/one cash credit in both path orders, ledger reconciliation, and live comparators (`claimPayoutCents`, `settleEnergyContracts`) are all source-verified and probed.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | `credits settled` guard is duplicated in three paths; no shared authority |
| F2 | Low | Auto paths pay an unvalidated stored quote; explicit tool pays catalog price |
| F3 | Low | Night duplicate attempts are silent; only explicit tool returns `ALREADY_SETTLED` |
