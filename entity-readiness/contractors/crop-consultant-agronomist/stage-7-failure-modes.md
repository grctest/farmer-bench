# Stage 7 — Cancellation, penalties and failure modes

**Verdict: partially functional.** Out-of-scope topics, short briefs, exhausted budgets and insufficient cash all reject with specific non-destructive codes and no charge, and no agronomist path mints cash or crashes. There is no cancellation action and no functioning second-opinion recovery: a conflicted reply locks treatment instead.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Out-of-scope topic → `VALIDATION_ERROR`, no charge | `src/farmbench/engine/consultation.ts:193-208` (before `:246`) | source-verified | Executed | Pass |
| Short brief → `VALIDATION_ERROR`, no charge | `consultation.ts:209-212` | source-verified | Executed | Pass |
| Exhausted budget → `RECORD_CAP_EXCEEDED`, no charge | `consultation.ts:213-222` | source-verified | Executed | Pass |
| No cash → `INSUFFICIENT_FUNDS`, no charge | `consultation.ts:223-226` | source-verified | Executed | Pass |
| All codes registered (no harness `HARNESS_ERROR` from agent input) | `tools/tool-codes.ts` contains `UNKNOWN_PRODUCT`, `VALIDATION_ERROR`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`; `dispatcher.ts:1408-1418` | source-verified | Observable | Pass |
| No cash mint / harness crash on agronomist path | fee debit only (`consultation.ts:246-262`); finite confidence clamp (`:308-315`); bounded brief slice (`:237`) | source-verified | Settled | Pass |
| Low confidence or conflict → `seek_second_opinion` | `consultation.ts:320-321` | source-verified | Effective | Pass |
| Failed/cancelled consult recoverable with no early reply | no cancel action in `tools/registry/consultation.ts:31-86`; `seek_second_opinion` → permanent block `field-work-resistance.ts:140-154` | source-verified | Observable | Fail (AGRO-001) |
| Second opinion possible when conflict disclosed | only `crop`-qualified specialist is the conflicted agronomist (`consultation.ts:99-108`); a second consult repeats the block | source-verified | Repeatable | Fail (AGRO-001) |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation action:'request'`/`'status'`; no `cancel`/`withdraw` action exists (`tools/registry/consultation.ts:30-86`).
- **Registration / availability predicate.** Single `observe` entry, phase `M/A/E`, no prereq (`tools/registry/consultation.ts:21-24`; `tools/registry.ts:498-517`).
- **Handler.** `tools/registry/consultation.ts:27-86`; rejections return `{state: result.state, code: result.code}` with unchanged state (`:58-62`).
- **Engine mutation.** All four failure branches in `requestConsultation` return the input `state` before `postLedgerEntry` (`consultation.ts:190-226,246`).
- **Scheduler / Night caller.** No early reply path: reply only in `advanceConsultationNight` gated by arrival (`consultation.ts:289-297`), called by `finance-system.ts:139`.
- **Persisted state + invariants.** Seam validated `invariants-extra.ts:1006-1044`; rejection writes nothing.
- **Observation / alert.** Rejection codes visible in tool envelope via `toolStatusForCode` (`tools/registry-types.ts`); `CONSULT_REPLY_READY` notice only on resolution (`consultation.ts:340`).
- **Ledger / NAV settlement.** No charge on any rejection; no clawback path.
- **Exact source symbols / evidence class.** All `source-verified`; "rejections rather than silently answered" is `committed-artifact` (`consultation.ts:94-98` comment).
- **Named cross-checks.** `requestConsultation` `consultation.ts:183`, result codes in `tool-codes.ts`, `sprayThresholdBlock` `field-work-resistance.ts:90`.

## Gaps carried forward

- AGRO-001 (Critical): no working recovery from conflicted/low-confidence advice.
- AGRO-006 (Low): wrong tool name can itself be a discovery-time `NOT_FOUND` failure.
