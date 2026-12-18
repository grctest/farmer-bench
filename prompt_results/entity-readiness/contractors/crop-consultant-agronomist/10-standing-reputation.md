# Stage 10 - Standing and reputation consequences

**Stage verdict: Partially functional.** Standing is persisted, updated on
booking/reply/cancel, displayed by status, and the conflict flag is durable
and engine-written. But standing never affects the agronomist's fee, terms or
reply confidence, and the duplicate `crop_consultant` key is written and never
read.

Fixed context: seed `agronomist-audit-2026` (reasoning only), ruleset
`realism_v1`, opening `buildStartingState(loadCatalogBundle())`, horizon 365
days / 1,460 ticks. Runtime not re-probed.

## Evidence matrix

| Requirement | Evidence (current source) | Class | Status |
| --- | --- | --- | --- |
| Counterparty standing is persisted | `COUNTERPARTY.agronomist='agronomist'`, `cropConsultant='crop_consultant'` (`reputation.ts` 29-30); records live in `state.reputation.counterparties` (`adjustReputation` 240-248) | SV | Pass |
| Updated by the consultation | booking +1 for both keys (`consultation.ts` 557-571); reply +/-1 (765-786); cancel -1 (1615-1630) | SV | Pass |
| Read by the consultation path | `cropConsultantStanding` reads `agronomist` (1671-1683); status publishes it (251) | SV | Pass for display |
| ...and consequential | no price/terms/quality consumer: `feeMultiplier` is vet-only (465-470); reply `terms = 1` unless vet (622) | SV | Fail (AGR-AUD-06) |
| Reliability 0.86/0.12 applied consistently | `skill = accuracy * briefQuality`; bias subtracted; conflict bias shift (621-637) | SV | Pass |
| Conflict flag durable and observable, not caller-supplied | record field 518; invariant equality 1598; status 266; alert 1439 | SV | Pass |
| `consult.reliability` reflects the recorded accuracy | same stream and formula as above; determinism per seed/day/id | SV | Pass |
| Second opinion possible when conflict disclosed | `resolveSecondOpinion` 1084-1177; spray hold clears after `secondOpinion.cleared` (241) | SV | Pass (see AGR-AUD-10) |

## Full trace

| Layer | Detail | Class |
| --- | --- | --- |
| Public tool/action | booking, status, resolve_second_opinion, cancel | SV |
| Exact schema | no standing arguments exist; caller cannot set a score | SV |
| Registration/availability | M/A/E | SV |
| Handler | status publishes `cropConsultantStanding` (251); resolve case 316-351 | SV |
| Engine mutation | `adjustReputation` calls at booking/reply/cancel; `resolveSecondOpinion` writes the record only | SV |
| Scheduler/Night caller | reply standing at Night (`finance-system.ts` 184) | SV |
| Persisted state | `ReputationState.counterparties` + `ConsultationRecord.secondOpinion` | SV |
| Observation/alert | conflict disclosed; standing appears only in `status` | SV |
| Ledger/NAV | reputation is explicitly not valued into NAV (`reputation.ts` header lines 1-5) | SV |

## Detail

One event moves two counterparty records: `agronomist` and `crop_consultant`.
The latter has no reader in the engine or tool layer - it is seeded at opening,
adjusted three times, and otherwise inert. `cropConsultantStanding` reads only
`agronomist`, so even the published "crop consultant standing" is the
agronomist key. This is either a leftover split or an unfinished alias; either
way the two keys can diverge (e.g., a state edited by another system that only
writes one) and the readout would not notice.

A second opinion is available and does clear the spray hold. On the
single-source path it is free and always clears (see AGR-AUD-10).

## Findings touching this stage

- **AGR-AUD-06 (Medium)** - standing advertised but not priced; duplicate
  write-only key.
- **AGR-AUD-10 (Low)** - free, always-clearing second opinion.
- **AGR-AUD-12 (Low)** - invariant does not validate the second-opinion record.

## Not re-probed

No reputation movement was executed.
