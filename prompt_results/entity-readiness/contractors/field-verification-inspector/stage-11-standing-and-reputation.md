# Stage 11 — Standing and reputation

**Stage verdict: Partially functional.** A failed `spray_card` check lowers a neighbour's standing by 5 and adds a complaint, and that standing is priced into NAV through the environmental-quality bucket, so the failure has a live, durable consequence. A passing inspection, however, moves no standing or reputation band beyond the NAV credit; `verificationFieldsFor` never consults standing, and no buyer-reputation path can override a failed check. Runtime was not re-probed.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Standing effect is handler-side, not a schema argument (source-verified). |
| Reachable | Pass | Requires a neighbour to exist; falls back through neighbouring list (source-verified). |
| Executed | Pass | Standing mutation occurs on `spray_card` ISSUE (source-verified). |
| Effective | Partial | Failure moves neighbour standing; pass side is neutral (source-verified). |
| Observable+recoverable | Pass | Notice code `SPRAY_DRIFT_RECORD` and result data disclose the effect (source-verified). |
| Settled+durable | Partial | Standing delta persists and is priced in NAV; no cash (source-verified). |
| Repeatable+economical | Pass | Bounded once per accepted ISSUE call (source-verified). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol (file:line) | Result |
|---|---|---|---|
| `spray_card` ISSUE lowers neighbour standing by 5 and adds complaint | source-verified | `src/farmbench/tools/registry/scheduler.ts:796-819` (`standing - 5`, `complaints + 1`) | Pass |
| Standing delta priced into NAV | source-verified | `src/farmbench/engine/scoring.ts:366-377` (`STANDING_CENTS_PER_POINT = 400`, neutral 50 at `228-230`) | Pass |
| Passing inspection does not move any standing band | source-verified | `src/farmbench/engine/verification.ts:578-624` reads no community/standing state | Pass (flagged) |
| Buyer/counterparty reputation cannot override a failed check to mint credit | source-verified | `verification.ts:612-624` (credit gate has no reputation input) | Pass |
| Failed inspection does not silently improve standing | source-verified | `scheduler.ts:796-819` only decreases standing; no pass-side increase anywhere in `520-948` | Pass |
| Advisory standing rating does not consume verification outcomes | source-verified | `src/farmbench/engine/advisories.ts#standingRating` has no verification import | Pass (flagged) |

## Full operational trace

- **Public tool/action + exact schema.** `verify_field` has no standing or reputation argument (stage 1, source-verified).
- **Registration / availability predicate.** As stage 1.
- **Handler.** `scheduler.ts:753-900` ISSUE branch; `spray_card` sub-branch at `796-819` picks a beekeeper/town/first neighbour and decreases standing/complaints.
- **Engine mutation.** Community seam neighbour object updated in place via immutable map (`scheduler.ts:804-818`); no other standing mutation in the verification path.
- **Scheduler/Night caller.** None; standing delta is immediate. Night passes may later price standing through scoring, not through a verification-specific system.
- **Persisted state + invariants.** Neighbour state is part of persisted state; `assertStateInvariants` checks community standing bounds (`src/farmbench/engine/state/invariants-community.ts`). Verification seam itself has no invariant (stage 10).
- **Observation/alert.** `downstreamCode = 'SPRAY_DRIFT_RECORD'` in result and notice (`scheduler.ts:797`, `906-916`); neighbour standing is surfaced in observation views (`src/farmbench/engine/observe-views.ts`).
- **Ledger/NAV settlement.** No ledger posting for standing; NAV effect via `environmentalQualityBreakdown` (`scoring.ts:366-377`, `498`, `526`). Credit remains a separate NAV bucket.
- **Exact source symbols.** `scheduler.ts` spray-card branch (796-819); `scoring.ts#environmentalQualityBreakdown` (311), constants at `228-230`; `verification.ts#verificationFieldsFor` (578); `advisories.ts#standingRating`; `invariants-community.ts`.
- **Evidence class.** All **source-verified**. `lat.md/engine-support.md:13-16` describes advisory standing as report-only (**committed-artifact**). No **runtime-probed** evidence.

## Findings raised

- **FVI-12 (Low)** — pass-side standing is neutral; the only standing move is negative on a failed spray-card. Flagged explicitly as required by the prompt.
- **FVI-01 (High)** — the pass-side economic signal is the non-cash NAV credit only.
