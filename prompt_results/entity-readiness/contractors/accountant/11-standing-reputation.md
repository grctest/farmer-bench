# Stage 11 — Standing and reputation

**Entity:** `accountant` · **Evidence:** source-verified only; runtime not re-probed.
**Fixed context:** seed `contractors-accountant`, ruleset `realism_v1`, canonical opening, horizon 365 days.

## Evidence matrix

| # | Claim | Evidence class | Source |
|---|---|---|---|
| 11.1 | The reputation graph has no accountant counterparty; it lists vet, agronomist, crop consultant, nutritionist, contractor, beekeeper, workers, regulator, coop, landlord and others | source-verified | `reputation.ts#COUNTERPARTY` (16–40) |
| 11.2 | No accountant path calls `adjustReputation` on booking, settlement or cancellation | source-verified | `consultation.ts` (548–580, 764–786, 1605–1639) |
| 11.3 | Reputation bands are trusted/good/neutral/watch/blacklisted from score; they cannot move without a writer | source-verified | `reputation.ts#reputationBand` (93–100); `REPUTATION_TRUSTED_MIN_SCORE` (90) |
| 11.4 | The lender standing band STRONG/STABLE/WATCH/RESTRICTED is derived from open breaches, package completeness and rating; it is not a persisted reputation | source-verified | `lender.ts#lenderStandingBand` (1305–1317) |
| 11.5 | The accountant can change the lender band only indirectly, by completing the package; the consultation itself does not touch breaches or rating | source-verified | `registry/finance-credit.ts#file_lender_package` (689–702) |
| 11.6 | The tool description states the lawyer's no-conflict/standing-neutral posture but not the accountant's | source-verified | `registry/consultation.ts` description (165) |
| 11.7 | No claimed accountant reputation effect exists in source or docs; the only mention is the specialist list | source-verified | grep `accountant` across `src/`: `consultation.ts`, `finance-credit.ts` description, `invariants-extra.ts` |

## Full trace

- **Public tool/action and schema.** `manage_consultation action=status` publishes `conflict:false` for the accountant; no reputation field.
- **Registration and availability predicate.** `observe` / `M/A/E`.
- **Handler.** `registry/consultation.ts`.
- **Engine mutation.** None to reputation.
- **Scheduler/Night caller.** None for reputation.
- **Persisted state and invariants.** `assertReputation` validates the graph; the accountant is absent from it.
- **Observation/alert.** No accountant standing readout.
- **Ledger/NAV settlement.** Reputation is never valued into NAV (`reputation.ts` header 1–5).
- **Exact source symbols.** `COUNTERPARTY`, `reputationBand`, `lenderStandingBand`, `REPUTATION_TRUSTED_MIN_SCORE`.
- **Evidence class.** Source-verified.

## Gate verdict

- **Effective: pass as standing-neutral.** Using the accountant moves no buyer/lender *reputation* band. The only standing-like change is the derived lender band improving when the projection completes an in-window package; that is a package effect, not a consultation reputation write.
- **Explicit flag:** accountant is no-conflict and standing-neutral, but that is not documented on the tool description (ACC-L4).

## Findings

- [ACC-L4](findings-and-fixes.md#acc-l4).
