# Findings and fixes — Crew-development farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift). Every open finding carries an exact file/symbol fix plus a positive and negative regression scenario.

Status re-derived from current source on 2026-11-29. RESOLVED items no longer reproduce and are not carried forward. Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Open findings

| ID | Sev | Stage(s) | Current-source finding | Source path / symbol | Fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| CW-01 | Medium | 4 | setSpendLimit validates only worker existence and finite non-negative limitCents; no published cap or manager-authority guard prevents writing an arbitrarily large spend authority to the worker seam. | engine/workforce.ts#setSpendLimit (:825-844); tools/registry/workforce.ts spend_limit (:204) | Bound limitCents by a published MAX_SPEND_AUTHORITY_CENTS and require an owner/foreman authority argument in tools/registry/workforce.ts spend_limit. | A foreman attempting a limit above the published cap receives LIMIT_EXCEEDED and the seam is unchanged. | The owner sets a within-cap limit and delegate_work_order honors it at activation. |
| CW-02 | Medium | 2,3 | setWorkerSpecialty checks only worker.skill >= minSkill while attemptCertification is a separate path; a production specialty can reach scheduler qualification without a named safety certificate even though spray requires named certs. | engine/workforce.ts#setWorkerSpecialty (:942) and #attemptCertification (:957); tools/registry/field-work.ts spray certification gate | Require the safety certificates needed by the target specialty in setWorkerSpecialty, or return MISSING_CERTIFICATION with enablingTool manage_workforce certify. | Assigning spray_hand without sprayer_applicator/wps_handler is rejected with a named enabling tool. | A certified worker is assigned and qualifies for a spray work order. |
| CW-04 | Low | 1 | hireMarketPoolSize/hireSurgeMultiplier have live registry callers and public exports, but get_hire_market and hire_worker are separate calls bound only by a candidate index; the hired candidate/price is not bound to a quote id. | tools/registry/labor.ts#get_hire_market (:888-904) and #hire_worker (:311); engine/labour-management.ts#hireMarketPoolSize#hireSurgeMultiplier | Have get_hire_market return a quote id consumed by hire_worker so candidate and pay bind to the advertised pool. | A hired worker matches the advertised candidate id and pay from the quote. | A stale quote id is rejected after a market refresh. |

## Now resolved since the prior v6 audit (source-verified, not open)

| ID | Prior sev | Current-source observation | Evidence class |
|---|---|---|---|
| CW-03 | Low | nextDutyCompletionId is used at workforce.ts:511/:684/:781 and a lastDoneDay/interval guard prevents same-day duplicate completion; notices use uniqueNoticeId. | source-verified |

Continuity: each resolved item was re-read this session and removed from the open set rather than silently dropped.
