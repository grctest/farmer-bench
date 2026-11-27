# Stage 6 — Payroll analogue: prices, terms and settlement

This stage verifies that standing-adjusted prices/terms post once through `postLedgerEntry`, settle through the normal cash/receivable path, move materially with standing, worsen on complaint/default, and cannot be overridden by the caller.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Standing-adjusted price posts once through `postLedgerEntry` | `trade_with_neighbour` (price from `neighbourPriceCents`) | order 85, phase `M/A/E` | one `applyCashLedger` call per buy/sell, one standing delta | none | cash safe-integer invariant; standing bounded | result unitPrice/total | single balanced post, no receivable for neighbour trade | `tools/registry/community.ts#applyCashLedger:68`, `#trade_with_neighbour:332`, `engine/ledger.ts#postLedgerEntry:132` | source-verified |
| Higher standing demonstrably yields better price/terms within a published band | band thresholds + multiplier functions | n/a | source arithmetic: sell 0.95..1.05, buy 1.05..0.95 over standing 0..100 | n/a | n/a | band in `get_community` | n/a | `engine/community.ts#communityStandingMultiplier:98`, `#communityTermsMultiplier:106`, `#communityStandingBand:88` | source-verified |
| Complaint/default worsens terms | `file_complaint` `kind`, `magnitude` (schema exposes `kind`, `neighbourId`; `magnitude` not in per-tool closed schema) | order 88, phase `M/A/E` | `recordNeighbourComplaint` docks standing via `complaintStandingDelta` | night causal/event complaints also dock standing | standing/complaints persisted | `get_community` band; complaint alerts | complaint has no direct price post; terms worsen via lower standing | `tools/registry/community.ts#file_complaint:671`, `engine/community.ts#complaintStandingDelta:130` | source-verified |
| No caller override of standing-derived price | no price arg on `trade_with_neighbour` | n/a | price from catalog base price + standing | n/a | n/a | n/a | n/a | `tools/registry/community.ts#neighbourPriceCents:55` | source-verified |

## Full trace

**Public tool/action and exact schema.** `trade_with_neighbour` schema has no price field, so a caller cannot supply a price. The standing basis is `neighbour.standing` from `findNeighbour(state, neighbourId)`, i.e., persisted truth rather than a caller label. `file_complaint` schema exposes `kind` and `neighbourId`.

**Registration/availability predicate.** Single registrations, phase `M/A/E`, no availability predicate.

**Handler and engine mutation.** Each successful trade posts one balanced entry: buy debits `seed` expense and credits cash; sell credits `other_income` and debits cash. The standing delta is applied through the same state transition. There is no receivables leg — neighbour trades are cash-and-carry, which is consistent with the engine-derived price and avoids a caller-controlled payable.

**Scheduler/Night caller.** Night causal complaints (`applyCommunityComplaintEvents`, called from `finance/lifecycle-night.ts#communityComplaintsNight:17`) can lower standing, which indirectly worsens the next day's price/terms. No separate Night settlement writes neighbour cash.

**Persisted state and invariants.** Cash is checked as a safe integer by `assertStateInvariants` (`invariants.ts#...:967`). Inventory quantities/values are also required to be safe integers (`invariants.ts#assertNonNegative:855`) — NF-02 shows the buy/sell path can emit fractional quantities.

**Observation/alert.** The trade result discloses `unitPriceCents`, `totalCents`, `quantity`, `productId`. `get_community` discloses the resulting band. Complaint notices/observations disclose standing damage through `communityAlerts` (`community.ts#communityAlerts:974`).

**Ledger/NAV settlement.** `postLedgerEntry` (`ledger.ts:132`) rejects unbalanced postings but does not verify the economic source of income. NAV reads cash (`scoring.ts`), so an engine-derived sale is correctly reflected; an unearned income (NF-01) would inflate NAV.

**Source arithmetic (standing 50 → 85 → 15).** Sell multiplier = `0.95 + standing/1000`: 1.000 → 1.035 → 0.965. Buy multiplier = `1 - (standing-50)/1000`: 1.000 → 0.965 → 1.035. A complaint that drops standing from 50 to 38 (`complaintStandingDelta('drift',1)` = −12 by default magnitude band) moves sell price from 1.000× to 0.988× and buy price from 1.000× to 1.012× — a real but small worsening.

## Stage verdict

**Partially functional.** Standing-derived price/terms are engine-set, post once through the canonical ledger, and move materially with standing; complaint/default worsens them indirectly. Gaps: no receivable path for neighbour trade (acceptable by design), caller-controlled `magnitude` can collapse standing instantly (NF-09), and `share_equipment`'s caller-chosen fee (NF-01) is a separate cash mint on a different tool.

Gates: Exposed pass; Reachable pass; Executed pass (NF-02); Effective pass; Observable pass; Settled pass for trade, fail for lend fee; Repeatable not probed.
