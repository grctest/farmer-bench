# Stage 2 — Agritourism

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`offer_agritourism`: seasonal offering IDs, daily headcount, active non-crop policy above 20 heads, labour postings, standing-scaled gross, duplicate events, and rejection recovery.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` order 130 | `markets`, `M/A/E`, one registration |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `offeringId/offering_id`, `heads` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | `heads` numeric validation |
| Handler | `offer_agritourism` invoke | `isAgritourismOffering` gate; numberArg heads |
| Engine mutation | `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism`, `src/farmbench/engine/programs.ts#nonCropCoverageForAgritourism`, `src/farmbench/engine/non-crop-insurance.ts#policyActive` | season, headcount, policy, hours, record-cap gates |
| Scheduler / Night caller | none (synchronous event) | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState` | events capped at `MAX_AGRITOURISM_EVENTS` |
| Observation | `get_enterprise_status` events list | event id `AGRI-<year>-<n>` |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents` | cash debit / `other_income` credit plus labour cost |

## Positive path

`hostAgritourism` scales gross by neighbour standing (`standingFactor` 0.8–1.2), posts revenue and labour in balanced ledger entries, updates neighbour standing, and appends an event. Owner-hours and daily heads are bounded by `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY` (8) and `MAX_AGRITOURISM_HEADS_PER_DAY` (80).

## Negative / guard path

`UNKNOWN_PROGRAM`, `CAPACITY_EXCEEDED` (per-offering max, daily head/hour caps, or record cap), `OUT_OF_SEASON`, `INSURANCE_REQUIRED` with `enablingTool: 'enroll_non_crop_policy'`, and `INSUFFICIENT_FUNDS` for labour. Rejections return the original state and disclose booked heads/hours.

## Findings

No stage-specific finding.
