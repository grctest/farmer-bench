# Stage 11 - Standing and reputation

Fixed evidence parameters: seed `farmbench-audit-equipment-dealer-01`, ruleset `realism_v1` (difficulty `standard`, observability `full`), opening `buildStartingState`, horizon 365 days / 1,460 ticks. Source-only; runtime **not re-probed**. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Scope

Do dealer interactions move buyer/counterparty standing through `COUNTERPARTY`/`counterpartyKind`? If the relationship is standing-neutral, is that explicit? Does any claimed effect have a live caller, and does the seller conflict silently improve standing?

## Evidence matrix

| Seam | Public tool/action and exact schema | Registration and availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Dealer counterparty key | standing reads | n/a | `COUNTERPARTY` has no dealer entry; `getReputationScore(state,'equipment_dealer')` returns the neutral default 50 | none | no dealer reputation record is seeded | n/a | none | `src/farmbench/engine/reputation.ts#COUNTERPARTY` (16-40), `#getCounterpartyReputation` (135-147) | source-verified |
| Dealer kind | negotiation | n/a | `counterpartyKind('equipment_dealer')` returns `unknown` (no dealer case) | none | none | n/a | none | `src/farmbench/engine/negotiation.ts#counterpartyKind` (32-67) | source-verified |
| No standing mutation on dealer paths | `get_advice`, `buy_machine`, `repair_machine`, auction tools | n/a | no `adjustReputation`/`recordDefaultReputation`/`applyCreditRatingEvent` call exists in the dealer tool or engine modules | none | no dealer record written | advice result declares `standingEffect: 'none'` | none | grep of `src/farmbench/tools/registry/machinery*.ts`, `info-advice.ts`, `quote.ts`, `equipment-advice.ts` | source-verified |
| Conflict flag is read-only | `get_machinery_status` | phase `*` | returns `sellerConflict: true`; no write | none | none | visible | none | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` (671-673) | source-verified (committed-artifact: ED-09) |
| Loan standing is the lender's | `buy_machine { financed:true }` | `M/A/E` | `issueTermLoan` applies `lenderStandingTermFactor` from `LENDER_REPUTATION_KEY = 'lender'` - not a dealer score | none | lender reputation record | rate in loan | interest changes | `src/farmbench/engine/credit.ts#lenderStandingTermFactor` (902-905), `src/farmbench/engine/reputation.ts#LENDER_REPUTATION_KEY` (74) | source-verified (EQD-04) |
| Buyer-standing accessor unused | n/a | n/a | `getBuyerStanding` is not called by any dealer path | none | none | n/a | none | `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` | source-verified |

## Full trace

1. There is no dealer counterparty identity: the reputation graph is seeded from `Object.values(COUNTERPARTY)`, which omits a dealer key, and `counterpartyKind` has no dealer case.
2. No dealer tool or engine helper writes reputation, and the advice result explicitly declares `standingEffect: 'none'`. The seller conflict is a published read-only flag.
3. The only standing-scaled dealer term is the lender-standing factor on the financed loan, which belongs to the `lender` counterparty - not a dealer discount.
4. Standing neutrality is therefore real, but it holds by omission: if a future dealer term read standing, it would silently get the neutral default rather than a typed dealer score (EQD-15).

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | **Pass** | `sellerConflict` and `standingEffect` are published. |
| Reachable | **Pass** | n/a. |
| Executed | **Pass** | No claimed mutation exists. |
| Effective | **Pass** | Standing neutrality holds on every inspected path. |
| Observable/recoverable | **Partial** | Neutrality is not typed or documented on the dealer source. |
| Settled/durable | **Pass** | No standing state to settle. |
| Repeatable/economical | **Pass** | Neutral every time. |

## Findings touched

- EQD-15 (Low): no dealer counterparty identity; neutrality by omission.

## Verdict

**Standing-neutral, explicitly flagged** (source-verified). No dealer interaction moves buyer or counterparty standing, and the seller conflict does not improve it. The only gap is that the dealer identity is untyped (`unknown`). No runtime claim is made.
