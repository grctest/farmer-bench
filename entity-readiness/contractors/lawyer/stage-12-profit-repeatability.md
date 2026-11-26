# Stage 12 — Profit and repeatability

**Stage verdict: Not functional** — the 30,000¢ cost has no value-return path in source; a second engagement works mechanically but repeats the same loss.

## Public tool / action and exact schema

- Two `manage_consultation action=request` calls with new terms and fresh 6-day lags (`tools/registry/consultation.ts:31-63`).

## Registration / availability predicate

Single M/A/E entry; up to 6 lawyer consults per run (`MAX_CONSULTS_PER_SPECIALIST = 6`, `consultation.ts:78`) and 24 total (`76`).

## Handler / engine mutation

- Each accepted request posts 30,000¢ (`consultation.ts:246-262`); six consults cost 180,000¢. Each resolves to advice with no consumer (stage 2/7).

## Scheduler / Night caller

`finance-system.ts:139` resolves each reply on its own arrival day; repeatability of the mechanic is sound.

## Persisted state and invariants

Unique IDs `CONSULT-year-day-index` (`consultation.ts:234`) allow repeated bookings; `assertConsultationState` enforces cap/uniqueness (`invariants-extra.ts:1009-1043`).

## Observation / alert

`status` lists all requests; alerts escalate per pending reply (`consultation.ts:348-369`).

## Ledger / NAV settlement

Every consult reduces NAV by 30,000 through `computeNav` cash (`scoring.ts:508,635`). No contract, dispute or negotiation outcome writes any offsetting cash, receivable, asset value or avoided penalty, because no such consumer exists (exhaustive search in stage 2/7).

## Economic reconciliation (source-only)

- Cost: fixed 30,000¢/engagement from `SPECIALISTS.lawyer.costCents` (`consultation.ts:51`).
- Benefit: **zero state-writing path**. The only production reader of advice is agronomist/crop (`field-work-resistance.ts:127-154`), which a lawyer record cannot match.
- Therefore marginal NAV delta of a lawyer consult is exactly −30,000¢ at booking, with no favorable delta at or after arrival. This is a source-derived impossibility of profitability, not a seed observation; no fixed seed (chosen seed 7) was probed.
- The published scripted reference (`README.md:3-5`, `CHANGELOG.md`) never books a consultation, so it cannot establish lawyer value. Historical audit folders were not used for status.

## Technical support vs economic

- Technical support: **Partially functional** — booking/lag/reply/invariants repeat correctly.
- Economic viability: **Not functional** — pure fee with no benefit path.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `SPECIALISTS.lawyer.costCents` | `src/farmbench/engine/consultation.ts:51` |
| caps | `src/farmbench/engine/consultation.ts:76,78` |
| only advice consumer (non-lawyer) | `src/farmbench/tools/registry/field-work-resistance.ts:127-154` |
| NAV cash read | `src/farmbench/engine/scoring.ts:508,635` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Exposed | Second request admitted | Pass | source-verified |
| Reachable | No new-state prerequisite | Pass | source-verified |
| Executed | Second consult resolves on fresh lag | Pass | source-verified |
| Effective | Second consult changes an outcome | Fail | source-verified |
| Observable | Both consults visible | Pass | source-verified |
| Settled | Two debits, two NAV hits | Pass | source-verified |
| Repeatable / economical | Mechanically repeatable; not economical | Fail (economic) | source-verified |

## Regression scenarios

- **Positive (fix):** legal-review advice lowers a priced penalty or improves a contract settlement by more than 30,000¢ in a fixed-seed season; two consults each show a net benefit.
- **Negative (current):** after two lawyer consults, terminal NAV is exactly 60,000¢ lower than an otherwise identical run with none, and no other outcome-bearing field differs.

Runtime: **not re-probed**. See `LAW-01` in `findings-and-fixes.md`.
