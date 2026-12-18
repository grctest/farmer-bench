# Findings and fixes — ecosystem-credit stacking farmer (re-audit)

Source-verified against current `src/farmbench` on this re-run. No tests, check chain, live provider or fixed-seed dispatcher probe were run; no finding below is `runtime-probed`. Line numbers are current-source leads; the symbol is authoritative.

## Resolved since prior audit (do not re-report as open)

Confirmed present in today's source; listed so the re-audit guard is honoured.

| Prior item | Current evidence | Class |
|---|---|---|
| Program-authority wave: certification enrolment confirmation / `certificationEvidenceCorroborated`, FSA day-137 check, CRP Night rental, persisted default consequences (`credit.ts#recordLoanDefaultConsequences`) | Out of scope to re-open; CRP conflict guard is live in both enroll/verify paths (`ecosystem-markets.ts#verifyEcosystemCreditsFromState:694`, `programs.ts:1544`, `advanced-systems.ts:2089`). | source-verified |
| Live verify binds caller `fieldId`/`loggedActions`/`practice` to operations-log rows | `ecosystem-markets.ts#ecosystemEvidenceValid` (L237-263) with `state` supplied at `verifyEcosystemCreditsFromState:657`; `practiceVerified` is not in the verify tool's closed schema (`advanced-systems.ts:2204-2215`) and is hardcoded true only after evidence passes (L722). | source-verified |
| F101-01 — one filed action cannot earn three credits | `catalog/ecosystem-markets.ts#ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` maps `cover_crop:['plant']`, `nutrient_management:['fertilize']`, `habitat_strip:['plant','terminate']`. | source-verified |
| Settlement once-guard is a note marker | Dedupe is the typed ledger once-key `ecosystemSettlementOnceKey` (`ecosystem-markets.ts:457-472`), used by all three paths; note is a legacy mirror (`400-408`). | source-verified |
| `recordId` missing from `settle_ecosystem_credits` / `cancel_ecosystem_enrollment` provider schema (older v6 finding) | `tools/input-schema-fallbacks.json` lists `recordId` for both; `TOOL_ARG_KEYS_BY_NAME` merges `raw.tools` (`input-schema-fallbacks.ts:297-313`). | committed-artifact + source-verified |
| "Practice evidence is forgeable / self-attested" framing | Resolved by the state-bound log-row check above. The **year-bound** remainder is still open (EC-02) and is reported at its current owner; the resolved self-attestation half is not re-reported. | source-verified |

## Open findings — severity-ranked

Severity: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift. The prompt's re-audit note labels the still-open item Medium, so its three sub-parts are ranked Medium/Low accordingly; no Critical/High finding survives the resolved wave.

---

### EC-01 [Medium] — Annual enrollment bypasses duplicate/stacking guards and fails open on practice evidence

**Where:** `src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool` (L2043-2193), specifically L2077-2105 and L2105 before `allocateEcosystemRecordId`. Guards: `src/farmbench/engine/ecosystem-markets.ts#ecosystemStackingConflict` (L324-335) and `#ecosystemEnrollmentDuplicate` (L338-351); reference implementation `src/farmbench/tools/registry/programs.ts#enroll_ecosystem_market_season` (L1588-1622).

**Why:** the season tool refuses `ALREADY_ENROLLED` and `PROGRAM_CONFLICT`; the annual tool never imports or calls either guard. It also filters eligibility to `no_field`/`unknown_field`, so `acres_exceed_field`, missing practice actions and a practice/crop mismatch are downgraded to `pendingEvidence` while the record is still appended and the fee charged (`ecosystemEnrollmentRecord` later throws only for a practice/crop mismatch, L191-195). Two records can claim one field-year and both pay a registry fee; verification then rejects one, so the pair is recoverable only by burning a verify call and a fee. An over-acreage record can never verify (`ecosystemEvidenceValid:253`). For a credit-only enterprise this is material agent friction and paid state corruption.

**Exact fix:**
1. In `advanced-systems.ts#enrollEcosystemTool`, before `allocateEcosystemRecordId` (L2105), call `ecosystemEnrollmentDuplicate(records, programId, fieldId, state.clock.yearIndex)` → return `ALREADY_ENROLLED` with `{programId, fieldId, yearIndex, existingRecordId}`, and `ecosystemStackingConflict(records, fieldId, state.clock.yearIndex)` → return `PROGRAM_CONFLICT` with `conflictingRecordId`, mirroring `programs.ts:1588-1622`. Import both symbols alongside the existing `ecosystem-markets.ts` imports (L21-30).
2. Replace the `fieldReasons` filter (L2077-2086) with a hard rejection whenever `eligibility.ok === false`, returning `FIELD_PRACTICE_INELIGIBLE` with all `eligibility.reasons` (so `acres_exceed_field`, `no_filed_practice:*`, `missing_practice_action:*` refuse enrollment instead of becoming `pendingEvidence`).
3. Stronger form: move the duplicate/stacking check into a shared `assertEcosystemEnrollmentAllowed(state, programId, fieldId)` helper called by `ecosystemEnrollmentRecord`, so no future registry can bypass it; keep the tool-level codes for agent feedback.

**Positive regression scenario:** from a fresh opening, `file_log_entry {action:'plant', targetId:'F-001'}` then `enroll_ecosystem_market {programId:'eco-carbon-cover', fieldId:'F-001', cropId:'corn', practice:'cover_crop', acres:20}` succeeds once; a second identical call on the same field-year returns `ALREADY_ENROLLED` with the first record id, and `enroll_ecosystem_market {programId:'eco-water-quality', ...}` on `F-001` returns `PROGRAM_CONFLICT`. An `acres: 999` call returns `FIELD_PRACTICE_INELIGIBLE` with `acres_exceed_field` and no fee is posted.

**Negative regression scenario:** enroll two different programs on two different fields in one year — both succeed (guards are field-year scoped, not global). Re-enroll the same program on the same field in the *next* year — succeeds and gets a new record id (year-keyed guards). A caller-supplied `recordId` that already exists still returns `VALIDATION_ERROR` (`advanced-systems.ts:2075-2086`) and is echoed in `ignoredArgs` only when unused.

**Evidence class:** source-verified.

---

### EC-02 [Medium] — Practice evidence is not year-bound

**Where:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceValid` (L237-263, match at L254-262), `#ecosystemFieldPracticeEligible` (L279-312, map at L304-309); `src/farmbench/engine/verification.ts#evaluatePracticeEvidence` (L599-626) and its `PracticeEvidenceRecord`; evidence writer `src/farmbench/engine/operations-log.ts#OperationsLogEntryState` (L34-46) / `#fileOperationsLog` (L199-248).

**Why:** `OperationsLogEntryState` has `yearIndex` and `day`, but the evidence gate matches only `filedByAgent && action=== && targetId===fieldId`, and `ecosystemFieldPracticeEligible` forwards only `{action,targetId,filedByAgent}` — the date is discarded before `evaluatePracticeEvidence` grades it. A prior-year `plant`/`fertilize` row still inside the 120-entry retention window (`operations-log.ts:14,80`) satisfies a current-year claim. One season of filed work can substantiate every later year's credits, defeating the per-year verification premise for a credit-only farm.

**Exact fix:**
1. In `ecosystemEvidenceValid`, add `entry.yearIndex === state.clock.yearIndex` to the `.some(...)` predicate at L255-262 (and reject a future-dated entry: `entry.yearIndex === state.clock.yearIndex`, optionally `entry.day <= state.clock.day`).
2. Extend `PracticeEvidenceRecord` in `verification.ts` with `yearIndex`/`day`; map them from the operations-log rows in `ecosystemFieldPracticeEligible` (L304-309); in `evaluatePracticeEvidence` (L606-612) filter `relevant` to the claim year (pass `claimYearIndex` into the input). Keep the no-state `loggedActions` caller path advisory-only and unchanged.
3. Return a specific reject reason `stale_practice_evidence` from `verifyEcosystemCreditsFromState` when the only matching rows are from a prior year, so the agent can file fresh work.

**Positive regression scenario:** file `plant` on `F-001` in year 0, enroll a one-season carbon record in year 1, verify with `loggedActions:['plant']` → rejected `stale_practice_evidence`; file `plant` on `F-001` again in year 1, verify → `OK` with one year of credits.

**Negative regression scenario:** file and verify `plant` on `F-001` in year 0, then re-enroll and verify the same field in year 1 after a fresh year-1 `plant` row → succeeds; the year-0 settlement once-key does not block the year-1 payment. A same-day verification of a freshly filed row still passes (no off-by-one on `day`).

**Evidence class:** source-verified.

---

### EC-03 [Medium] — Permanence clawback has no Night caller

**Where:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` (L954-993); callers only `#cancelEcosystemEnrollmentRecord` (L769-788, call L778), `#ecosystemPendingClawbackCents` (L1008-1019, call L1014), `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment` (L1712-1838, call L1744). No caller in `compliance.ts` / `financial-lifecycle.ts`.

**Why:** an agent that never calls `cancel_ecosystem_enrollment` keeps the paid cash and the NAV even after a permanence breach or reversal; `ecosystemPendingClawbackCents` only projects the liability on `get_ecosystem_markets`. The compliance Night sweep already runs `expireEcosystemRecordsForState`, so the hook point exists.

**Exact fix:** add a Night permanence audit next to `expireEcosystemRecordsForState` in `ecosystem-markets.ts` (called from `compliance.ts#sweepComplianceFilings` after L321, or fold into that helper) that, for each `verified` record, recomputes `ecosystemYearsHeld` and practice evidence; on breach, call `cancelEcosystemEnrollmentRecord({record, program, yearsHeld, reversalPct})` and post the clawback with `postLedgerEntry` under a typed once-key `ecosystem-clawback:<recordId>` plus a `NOTICE-ECOSYSTEM-CLAWBACK-<recordId>` notice. Guard with `hasLedgerOnceKey` so a replay cannot double-fine. Keep the projected `pendingClawbackCents` as a preview, not the posting authority.

**Positive regression scenario:** verify a one-season carbon record, then on a later Night remove/fail the backing practice evidence before the permanence anniversary → the Night pass cancels the record, debits `fines` for 2× the paid amount, credits `cash`/`accounts_payable`, emits the clawback notice, and a second Night does not post again.

**Negative regression scenario:** a verified record whose evidence stays intact and whose `yearsHeld >= permanenceYears` is untouched by the Night pass; `reversalPct:0` posts nothing; the voluntary `cancel_ecosystem_enrollment` path still works and is not double-fined by the Night pass (shared once-key).

**Evidence class:** source-verified.

---

### EC-05 [Medium] — Two Night authorities disagree on settlement price and conflict checks

**Where:** `src/farmbench/engine/financial-lifecycle.ts:246-315` versus `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState` (L834-928). Callers: `finance-system.ts:160` → `finance/lifecycle-night.ts:34` (financial Night) and `compliance.ts:321` via `settlementSweepsNight` / `lending-night.ts:120` (ecosystem Night).

**Why:** the financial pass prices with the current program (`ecosystemSettlementCents(record, program)`, L261) and skips the CRP conflict; when `options.ecosystemPrograms` is absent it expires a verified record **without paying** (L298-313). The ecosystem pass prices from the verification quote (L858) and checks CRP (L862-867), but only settles records whose previous status was `verified` (L850-856) — so if the financial pass expired it first, the ecosystem pass can never pay. The once-key prevents double payment but cannot restore a missed one. The comment at `ecosystem-markets.ts:410-415` ("one settlement price shared by the explicit tool and both Night passes") is inaccurate.

**Exact fix:** keep one Night authority. Delete the ecosystem block from `advanceFinancialLifecycles` (L246-315) and rely on `expireEcosystemRecordsForState`, or extract `settleOrExpireEcosystemRecords(state, clock, programs)` used by both. In the shared helper always pass the catalog programs, price from the verification quote, run the CRP check, and update the comment to match.

**Positive regression scenario:** a verified short-term record reaches its end day with a CRP conflict on the field → no cash posts, record expires with `ECOSYSTEM_RECORD_EXPIRED`, and no `ECOSYSTEM_CREDITS_SETTLED` notice. Without the conflict, exactly one payment posts at the verification quote and the record is marked settled+expired.

**Negative regression scenario:** two consecutive Nights with the same settled record → no second payment (shared once-key). A run that supplies no `ecosystemPrograms` still pays from the verification quote (no silent non-payment).

**Evidence class:** source-verified.

---

### EC-04 [Low] — `requiredActionsForPractice` fails open to `['plant']` for unknown practices

**Where:** `src/farmbench/engine/ecosystem-markets.ts#requiredActionsForPractice` (L266-276); map `src/farmbench/catalog/ecosystem-markets.ts#ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` (L20-26); reached from `#ecosystemFieldPracticeEligible` (L303) in the live verify path.

**Why:** a practice id absent from the catalog map falls through to keyword rules ending in `return ['plant']` (L275). Under the shipped catalog the path is latent (exact-practice enrollment admits only the three mapped practices), but adding a program/practice without updating the map silently makes one filed `plant` row sufficient — the fail-open shape the F101-01 remediation was meant to remove.

**Exact fix:** fail closed — if `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS[id]` is undefined, return `[]` and have `ecosystemFieldPracticeEligible` emit `unknown_practice:<id>` (or look up the program by `practice` from the catalog and reject `UNKNOWN_PRACTICE`). Restrict keyword rules to an explicitly advisory caller flag; do not use them in the verification path. Add a catalog/test invariant that every `program.practice` in `programs.json` has a map row.

**Positive regression scenario:** verify with a known practice (`habitat_strip`) → requires both `plant` and `terminate`; passing only `plant` returns `missing_practice_action:terminate`.

**Negative regression scenario:** a hypothetical program with `practice:'unknown_x'` filed with a `plant` row → verification rejects with `unknown_practice:unknown_x` rather than paying; no existing catalog program changes behaviour.

**Evidence class:** source-verified.

---

### EC-06 [Low] — Observation/opportunity readiness drift

**Where:** `src/farmbench/engine/observe-views.ts:1803-1821` (hardcoded `enablingTool: 'settle_ecosystem_credits'`, no `settlementQuoteCents`/evidence count/term fields); `src/farmbench/engine/profit-opportunities.ts:646-650` and `:924-929` (`sell_ecosystem_credits` availability checks `status==='verified' && creditsIssued>0`, not `ecosystemCreditsSettled`); `ecosystem-markets.ts#ecosystemEnrollmentTermYears` (L230-234) has no production caller.

**Why:** an enrolled/rejected record is told to call a tool that answers `NOT_VERIFIED`, a settled one is told to call a tool that answers `ALREADY_SETTLED`, and a settled record keeps occupying an opportunity slot. The agent cannot see per-record evidence count, settlement quote or term from the observation.

**Exact fix:** derive `enablingTool` from status (`verify_ecosystem_credits` for `enrolled`/`pending`, `settle_ecosystem_credits` for `verified && !settled`, `cancel_ecosystem_enrollment`/none otherwise); emit `settlementQuoteCents`, an evidence count from the operations log, and `termYears`/`endsYearIndex`/`endsDay` via `ecosystemEnrollmentTermYears`; add `!ecosystemCreditsSettled(record) && !hasLedgerOnceKey(state.ledger, ecosystemSettlementOnceKey(record))` to both opportunity predicates.

**Positive regression scenario:** an enrolled record's observation names `verify_ecosystem_credits`; a verified-unsettled record names `settle_ecosystem_credits` and shows its quote; `get_profit_levers` no longer lists `sell_ecosystem_credits` after settlement.

**Negative regression scenario:** a rejected record names no enabling tool (or `cancel_ecosystem_enrollment`); a verified-unsettled record still lists the lever; the ecosystem slice remains bounded by `SALES_SLICE_LIMIT`.

**Evidence class:** source-verified.

---

### EC-07 [Low] — Caller `loggedActions` accepted then discarded by annual enrollment

**Where:** `src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool` (L2066-2076 passes `loggedActions`); `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible` (input declares `loggedActions?` at L285, body never reads it at L287-312); handler `ignoredArgs` echoes only `recordId` (L2186-2188).

**Why:** violates the documented honour/echo/reject boundary policy (`lat.md/tools.md`): a caller believes the supplied actions contribute evidence, but eligibility reads only persisted state. No money is minted; it is agent-facing drift.

**Exact fix:** remove `loggedActions` from the `ecosystemFieldPracticeEligible` input type and from the annual handler call; or honour it by echoing `loggedActions` in `ignoredArgs` on the successful result. Do not silently accept.

**Positive regression scenario:** a call supplying `loggedActions:['plant']` reports `ignoredArgs:['loggedActions']` and still succeeds on state-backed eligibility; a call without it succeeds with no `ignoredArgs`.

**Negative regression scenario:** verification still rejects a claimed action that is absent from the operations log regardless of any `loggedActions` supplied at enrollment; the season tool is unaffected.

**Evidence class:** source-verified.

---

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 4 | EC-01, EC-02, EC-03, EC-05 |
| Low | 3 | EC-04, EC-06, EC-07 |

Top 3: EC-01 (guards bypassed / paid invalid enrollments), EC-02 (prior-year evidence pays current-year credits), EC-03 (permanence liability never auto-posted).
