# Findings and fixes — Crew-development farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/doc/helper drift). Every finding below cites exact source and gives a fix plus positive and negative regression scenarios.

## CW-01 — [Medium] setSpendLimit accepts any finite non-negative limit with no bound or owner check

**Current status (source-verified):** engine/workforce.ts:825-844 validates only worker existence and finite non-negative limitCents; no published cap and no manager-authority check before writing an arbitrarily large spend authority to a worker seam.

**Fix (exact file/symbol):** In engine/workforce.ts#setSpendLimit, bound limitCents by a published MAX_SPEND_AUTHORITY_CENTS and require an owner/foreman authority argument checked at the tool layer (tools/registry/workforce.ts spend_limit case).

- **Positive regression:** A foreman attempting to set a limit above the published cap receives LIMIT_EXCEEDED and the seam is unchanged.
- **Negative regression:** The owner sets a limit within the cap and delegate_work_order honors it.

## CW-02 — [Medium] Certification is not the only credential path; specialty floors can be met by training alone

**Current status (source-verified):** setWorkerSpecialty checks only worker.skill >= minSkill (workforce.ts:942); attemptCertification is a separate path (workforce.ts:957). A dangerous operation such as spray requires named certificates (tools/registry/field-work.ts:147), but a production specialty can be assigned without any certificate and passed to scheduler qualification.

**Fix (exact file/symbol):** In engine/workforce.ts#setWorkerSpecialty, require the safety certificates needed by the target specialty (or return MISSING_CERTIFICATION with enabling tool manage_workforce certify) so the worker record cannot claim dangerous-work readiness by skill alone.

- **Positive regression:** Assigning spray_hand without sprayer_applicator/wps_handler is rejected with a named enabling tool.
- **Negative regression:** A certified worker is assigned and qualifies for a spray work order.

## CW-03 — [Low] Duty completion ids have no explicit duplicate-completion guard in the tool response

**Current status (source-verified):** advanceStandingDuties (workforce.ts:635) writes attendance completions; no tool-level idempotency key is documented for a repeated run_round call, relying on seeded attendance to avoid duplicate work.

**Fix (exact file/symbol):** In engine/workforce.ts#advanceStandingDuties, key completions by (dutyId, workerId, yearIndex, day) and return existing completions on replay; expose the key in tools/registry/workforce.ts run_round result.

- **Positive regression:** Calling run_round twice on the same day leaves one completion per worker/duty.
- **Negative regression:** A new day creates a fresh completion set.

## CW-04 — [Low] hireMarketPoolSize/hireSurgeMultiplier are deterministic but not exposed as a single advertise-and-hire loop

**Current status (source-verified):** Both helpers have live registry callers (tools/registry/labor.ts:373, :558, :922) and public exports, but the market read and the hire action are separate calls with no binding quote id.

**Fix (exact file/symbol):** Have get_hire_market return a quote id consumed by hire_worker (tools/registry/labor.ts) so the hired candidate and price are bound to the advertised pool.

- **Positive regression:** A hired worker matches the advertised candidate id and pay from the quote.
- **Negative regression:** A stale quote id is rejected after a market refresh.

