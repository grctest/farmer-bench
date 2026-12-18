# Stage 4: Evidence authority — `eco-water-quality`

Verdict: **Partially functional** — the evidence authority itself is fully state-bound, but the Effective gate fails because measurement uncertainty is a caller label, not persisted truth. · Evidence class: **source-verified** (runtime not re-probed).

The question: does `verifyEcosystemCreditsFromState` derive verification from a persisted soil-test record and reject hand-built `practiceVerified` or `loggedActions` flags?

## Evidence matrix

| Gate | Status | Evidence (current source) | Exact symbol | Class |
|---|---|---|---|---|
| Exposed | Pass | `verify_ecosystem_credits` (order 124, domain `ecosystem_markets`, action `verify`, phase `*`) with a closed `inputSchema` (`additionalProperties: false`) admitting only `recordId`, `fieldId`, `field_id`, `loggedActions`, `practice`; `recordId` required | `advanced-systems.ts:2195-2215` | source-verified |
| Reachable | Pass | Unknown record → `UNKNOWN_RECORD`; unknown program → `UNKNOWN_PROGRAM`; CRP conflict → `PROGRAM_CONFLICT` before verification | `advanced-systems.ts:2216-2252` | source-verified |
| Executed — state authority | Pass | Tool calls `verifyEcosystemCreditsFromState(state, …)`; `practiceVerified: true` is supplied **internally** after state checks, never from caller args | `advanced-systems.ts:2258-2266`; `ecosystem-markets.ts:716-725` | source-verified |
| Executed — hand-built flags rejected | Pass | No `practiceVerified` key in the tool schema; `loggedActions` are matched against persisted operations-log rows with `filedByAgent: true`, `action`, `targetId === fieldId` | `ecosystem-markets.ts:237-263`; `verification.ts:599-626` | source-verified |
| Effective — soil test | Pass | `soil_test` measurement requires a current-year, result-available filed soil test on the claim field; stale/absent test → `missing_soil_test` | `ecosystem-markets.ts:360-379, :582-594`; `soil-test.ts:441-462` | source-verified |
| Effective — practice evidence | Pass | `nutrient_management` requires a filed agent `fertilize` action on the field; evaluated from persisted operations log | `catalog/ecosystem-markets.ts:20-26`; `ecosystem-markets.ts:266-276, :664-678` | source-verified |
| Effective — record-status gate | Pass | Only `enrolled`/`pending`/`verified` accepted; `cancelled`/`expired`/`rejected` → `record_not_active` | `ecosystem-markets.ts:646-656` (plus `:478-484`, `:538-544`) | source-verified |
| Observable | Pass | Coded `reasons` (`invalid_evidence`, `missing_soil_test`, `PROGRAM_CONFLICT`, `FIELD_YEAR_SETTLED`, `already_verified_this_year`, `measurement_advisory`) and `accepted` are returned | `advanced-systems.ts:2280-2288`; `ecosystem-markets.ts:657-743` | source-verified |
| Settled / NAV | Pass | Verification issues credits and a `settlementQuoteCents`; no cash moves; NAV bucket recognizes verified-unsettled records | `ecosystem-markets.ts:500-518, :747-766`; `scoring.ts:279-300` | source-verified |
| Repeatable | Pass | One verification per record per crop year (`lastVerificationYearIndex` short-circuit) and one field-year verification after settlement (`FIELD_YEAR_SETTLED`) | `ecosystem-markets.ts:599-601, :704-715` | source-verified |
| Credit quantity source | Note | The soil test is a pass/fail authority; quantity is the flat catalog rate `12 units/acre-year` less uncertainty, not the measured N value — consistent with `marketing-channels#Ecosystem markets` | `ecosystem-markets.ts:76-83, :610-615` | source-verified |

## Complete trace

- **Public tool / action and exact schema:** as in the matrix; aliases `field_id` → `fieldId` are normalized by `normalizeToolArgKeys` (`tools/registry.ts#normalizeToolArgKeys`, `runner/tool-validation.ts:256`).
- **Registration and availability predicate:** single entry (order 124), no placeholder/agentSafe gate, no `prerequisite`, phase `*` → admitted in every phase (`tools/registry.ts:962-970, :1054-1088`). The dispatcher's closed-schema validation rejects undeclared keys such as `practiceVerified` before the handler.
- **Handler:** builds evidence `{fieldId, loggedActions, practice}` from caller input (defaulting `practice` to the record's), checks CRP conflict, then delegates to the state-backed verifier and writes the returned record back.
- **Engine mutation:** on success sets `status: 'verified'`, `creditsIssued`, `creditUnit`, `measurementUncertaintyPct`, `settlementQuoteCents`, `lastVerificationYearIndex/Day`; on failure sets `status: 'rejected'`, `creditsIssued: 0`, `rejectionReason`.
- **Scheduler / Night caller:** none for verification; the Night pass only expires and auto-settles already-verified records (`compliance.ts:321` → `ecosystem-markets.ts:834-928`).
- **Persisted state and invariants:** all verification fields are enumerated and range-checked by `assertEcosystemRecord` (`invariants-advanced-systems.ts:1062-1090`), including the paired `settledYearIndex`/`settledDay` marker.
- **Observation / alert:** reasons are returned verbatim; `get_ecosystem_markets` exposes the resulting record and its NAV/clawback preview.
- **Ledger and NAV settlement:** no ledger entry at verification; `settlementQuoteCents` fixes the future payment so Night and tool settlement agree (`ecosystemSettlementCents`, `ecosystem-markets.ts:416-427`).
- **Repeatability / economics:** repeat in the same year is a no-op; the uncertainty used is `max(caller-or-record value, advisory ? 5 : 0)` (`ecosystem-markets.ts:604-609`). For `soil_test` programs `advisory` is false, so a caller-claimed 0 is applied — carried as F-03.

## Findings

- **F-03 (Medium, inherited from stage 3)** — caller-declared uncertainty is reused here and can zero the measurement haircut for a soil-test program. Fix belongs at enrollment plus a measurement-kind floor in the verifier; see `findings-and-fixes.md`. EW-04.

## Resolved since prior audit

- **Prior F-03, cancelled/expired re-verification (resolved):** the status gate now exists in all three verification functions — `verifyEcosystemCredits` (`ecosystem-markets.ts:478-484`), `verifyEcosystemCreditsForYear` (`:538-544`) and the live `verifyEcosystemCreditsFromState` (`:646-656`) — and a rejected record cannot be settled (`settle_ecosystem_credits` requires `status === 'verified'`, `advanced-systems.ts:2311-2313`).
- **Hand-built flags (resolved, per prompt's post-remediation note):** `practiceVerified` is not a public argument and is injected only after the state checks pass; `loggedActions` must map to persisted agent-filed operations-log rows. Source confirms both.
- **Prior soil-test authority (holds):** `filedSoilTestForYear` enforces sampled-in-current-year and result-available (`soil-test.ts:452-462`), so a stale test cannot clear the gate.
