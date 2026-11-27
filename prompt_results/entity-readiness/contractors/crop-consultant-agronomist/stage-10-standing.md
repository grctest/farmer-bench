# Stage 10 — Standing and reputation consequences

**Verdict: not functional.** Counterparty standing is persisted state in `src/farmbench/engine/reputation.ts`, but there is no `agronomist`/`crop_consultant` counterparty key and the consultation path neither reads nor updates reputation. The conflict flag is durable and observable through the consult record/status, but has no standing consequence.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| `COUNTERPARTY` is a persisted, bounded 0–100 score map | `src/farmbench/engine/reputation.ts:18-28,35,119-151` (`adjustReputation`) | source-verified | Settled | Pass (infrastructure) |
| `COUNTERPARTY` includes vet but not agronomist/crop_consultant | `reputation.ts:18-28` (`vet`, `contractor`, `inputSupplier`, …; no agronomist key) | source-verified | Exposed | Fail (AGRO-002) |
| Consultation reads standing | no import/call of `getCounterpartyReputation`/`getReputationScore` in `src/farmbench/engine/consultation.ts` | source-verified | Executed | Fail |
| Consultation updates standing | no `adjustReputation`/`recordSaleReputation` call in `consultation.ts:183-345` | source-verified | Settled | Fail |
| Reliability .86/.12 applied consistently | `consultation.ts:299-315` computed, but conflict dominates suggestion (`:318-322`) | source-verified | Effective | Fail (AGRO-003) |
| Conflict flag durable and observable | persisted `consultation.ts:244`, status `tools/registry/consultation.ts:79`, invariant `invariants-extra.ts:1033-1036` validates suggestion | source-verified | Observable | Pass |
| `consult.reliability` stream reflects recorded accuracy | `consultation.ts:300-306` uses published accuracy via `skill` (`:307`) | source-verified | Effective | Partial (AGRO-003) |
| Second opinion possible when conflict disclosed | no crop-qualified non-conflicted specialist (`consultation.ts:99-108`) | source-verified | Repeatable | Fail (AGRO-001) |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation` has no standing-related argument; `get_reputation_status` (if present in `tools/registry`) would show counterparties but has no agronomist entry to show.
- **Registration / availability predicate.** Not gated by reputation; the consult tool has no `available`/`prerequisite` (`tools/registry/consultation.ts:21-24`).
- **Handler.** `tools/registry/consultation.ts:27-86` has no reputation read/write.
- **Engine mutation.** `requestConsultation`/`advanceConsultationNight` mutate only ledger, cash, consultation seam and notices (`consultation.ts:246-344`); `state.reputation` is untouched.
- **Scheduler / Night caller.** Night finance calls `advanceConsultationNight` (`finance-system.ts:139`); the finance Night also runs reputation-related sale/settlement passes, but none credit an agronomist counterparty.
- **Persisted state + invariants.** `state.reputation` is checked by the general invariant hub; `assertConsultationState` validates the consult seam (`invariants-extra.ts:1006-1044`), but no invariant ties the two.
- **Observation / alert.** Conflict readable in `status` (`tools/registry/consultation.ts:79`); no standing band for the agronomist is published anywhere.
- **Ledger / NAV settlement.** Reputation is explicitly "not valued into NAV" (`reputation.ts:7`); only prices/terms multipliers exist (`:61-69`), and no consultation consumes them.
- **Exact source symbols / evidence class.** All `source-verified`; "counterparty standing" is `committed-artifact` in `lat.md/community-welfare.md` (no dedicated `reputation.md` exists at root).
- **Named cross-checks.** `COUNTERPARTY` `reputation.ts:18`, `adjustReputation` `:119`, `SPECIALISTS` `consultation.ts:16`.

## Gaps carried forward

- AGRO-002 (High): no agronomist counterparty; no reputation read/update by consultation.
- AGRO-003 (High): reliability model not consequential to advice.
