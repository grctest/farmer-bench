# Findings and fixes — Crew-development farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift). Every finding cites exact source and gives a fix plus positive and negative regression scenarios. Status is re-derived from current source; `RESOLVED` items were recently fixed and are no longer open.

## CW-01 — [Medium] [OPEN] setSpendLimit accepts any finite non-negative limit with no bound or owner check

**Current status (source-verified):** engine/workforce.ts:825-844 validates only worker existence and finite non-negative limitCents; there is no published cap and no manager-authority check before writing an arbitrarily large spend authority to the worker seam. source-verified.

**Fix (exact file/symbol):** In engine/workforce.ts#setSpendLimit bound limitCents by a published MAX_SPEND_AUTHORITY_CENTS and require an owner/foreman authority argument checked in tools/registry/workforce.ts spend_limit.

- **Positive regression:** A foreman attempting to set a limit above the published cap receives LIMIT_EXCEEDED and the seam is unchanged.
- **Negative regression:** The owner sets a limit within the cap and delegate_work_order honors it at activation.

## CW-02 — [Medium] [OPEN] Specialty floors can be met by training alone with no certificate

**Current status (source-verified):** setWorkerSpecialty checks only worker.skill >= minSkill (engine/workforce.ts:942) while attemptCertification is a separate path (:957). A production specialty can be assigned without a named certificate and passed to scheduler qualification, even though spray requires named certs (tools/registry/field-work.ts:186). source-verified.

**Fix (exact file/symbol):** In engine/workforce.ts#setWorkerSpecialty require the safety certificates needed by the target specialty, or return MISSING_CERTIFICATION with enablingTool manage_workforce certify.

- **Positive regression:** Assigning spray_hand without sprayer_applicator/wps_handler is rejected with a named enabling tool.
- **Negative regression:** A certified worker is assigned and qualifies for a spray work order.

## CW-04 — [Low] [OPEN] Hire-market read and hire action share no quote id

**Current status (source-verified):** hireMarketPoolSize/hireSurgeMultiplier have live registry callers (tools/registry/labor.ts:373,:558,:922) and public exports, but get_hire_market and hire_worker are separate calls with no binding quote id. source-verified.

**Fix (exact file/symbol):** Have get_hire_market return a quote id consumed by hire_worker in tools/registry/labor.ts so the hired candidate and price are bound to the advertised pool.

- **Positive regression:** A hired worker matches the advertised candidate id and pay from the quote.
- **Negative regression:** A stale quote id is rejected after a market refresh.

## Resolved since the prior v6 audit (source-verified)

These findings are recorded for continuity but are **not** open defects; each was verified fixed in current source and must not be carried forward.

### CW-03 — [Low] [RESOLVED] Duty completions are now deduplicated

**Evidence:** Historical finding claimed no duplicate-completion guard on repeated run_round calls. Current engine/workforce.ts uses nextDutyCompletionId (:511,:684) and a lastDoneDay/interval guard (:650-660) so a same-day replay does not create a second completion; notices also use uniqueNoticeId. source-verified.

**Resolution:** No fix needed.
