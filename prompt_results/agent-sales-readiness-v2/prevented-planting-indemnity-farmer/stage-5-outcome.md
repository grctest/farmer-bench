# Stage 5 — Outcome

**Question:** Does a fixed-seed year show one real cash posting while an unfiled or duplicate notice pays nothing?

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Status |
|---|---|---|---|
| A Night sweep settles due prevented-planting items | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` line 112 calls `settleDuePreventedPlanting` | source-verified | Pass |
| The sweep has a live tick caller | `engine/finance-system.ts` line 143 calls `settlementSweepsNight`; `createFinanceSystem` is assembled in `engine/systems.ts:215` (canonical `finance` slot in `engine/tick.ts:40`) | source-verified | Pass |
| Settlement posts a balanced cash/other-income ledger entry and removes the item | `engine/insurance-engine.ts#settleDuePreventedPlanting` lines 363–389 (`postLedgerEntry`, `finance.cashCents = accountBalanceCents(ledger,'cash')`, scheduled filter) | source-verified | Pass |
| Settlement emits a paid notice once per item | `insurance-engine.ts` lines 390–400 (`NOTICE-PREVENTED-PLANTING-${item.id}`, code `PREVENTED_PLANTING_PAID`) | source-verified | Pass |
| Unfiled / duplicate / unlinked paths write no scheduled item and no ledger entry | `registry/insurance.ts` lines 471–551 return early with `UNKNOWN_POLICY`, `UNLINKED_EVENT`, `ACREAGE_REPORT_MISSING`, `INVALID_ACRES`, `ALREADY_FILED` | source-verified | Pass |
| A fixed-seed observation of a single posting exists | No dispatcher probe run (no operator authorization) | not re-probed | Open |

## Trace

- **Tool/action:** `claim_prevented_planting` (morning/afternoon/evening) → scheduled item → Night finance sweep.
- **Handler (filing):** `registry/insurance.ts:465` (see stage 4).
- **Night caller:** `settlementSweepsNight` → `settleDuePreventedPlanting`, invoked by `createFinanceSystem` in the canonical `finance` tick slot.
- **Engine mutation:** `postLedgerEntry` debits `cash`, credits `other_income`; `finance.cashCents` is recomputed from the ledger; scheduled item removed; notice appended.
- **Ledger/NAV:** balanced posting; `scoreFarmRun`/`computeNav` read cash from the ledger-derived `finance.cashCents` (see `engine/scoring.ts#computeNav` line 757).
- **Observation:** `PREVENTED_PLANTING_PAID` notice visible through the observation/notices surface.

## What works

There is one live, end-to-end settlement path: filing writes a scheduled item, the Night finance system settles it exactly once, and the payout is a real cash debit backed by a balanced `other_income` credit. The dedupe marker is not consumed by settlement, so a second filing for the same policy/event/year is refused before any money moves. The docs' "single posting and reconciliation" requirement (`lat.md/finance.md#Ledger`, `lat.md/finance-night.md#Insurance and payroll`) is satisfied at the code level.

## What is broken or missing

Cash settlement is **source-verified, not runtime-probed**: no fixed-seed dispatcher run was authorized, so this audit cannot assert that a specific seed actually observed one posting, nor that an unfiled year paid zero. Separately, the claim tool accepts `acres` from the caller and only caps it at `min(filedAcres, insuredAcres)`; a caller who over-reports acres up to the filed cap receives the full indemnity even if no planting actually failed on those acres (the event, not the field, is the authority). This is a bounded authority gap rather than a mint.

## Fix

For runtime certainty, add a regression that runs a fixed-seed 365-day dispatcher with one filed claim and asserts exactly one `PREVENTED_PLANTING_PAID` notice and one cash/other-income pair. To close the acreage authority gap, derive eligible acres from the policy's `fields` and the event's affected-field seam rather than solely from the caller's `acres` argument, echoing any ignored caller acres.

## Regression scenarios

- **Positive:** one eligible multi-day event, one filed claim, one Night tick → exactly one balanced cash posting and one paid notice, and the scheduled item is gone on the next observation.
- **Negative:** no claim filed, or a second claim for the same key, or a claim linked to a non-qualifying event → zero `PREVENTED_PLANTING_PAID` notices and an unchanged `finance.cashCents` across the Night tick (apart from unrelated postings).
