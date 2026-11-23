# Stage 5 — Late liability

When a neighbour job runs late or is not completed, the agent expects a real cash debit and a standing consequence, with `customWorkLateLiabilityCents` pricing the claim. **It works only when the job actually earns income in that phase.** The helper is live and posts a balanced `losses` debit plus a cash reduction, but its claim is capped at `recordedCents` and the handler returns early before the standing block when the phase cap is already exhausted — so late work booked after the cap is full is consequence-free. The seed-1 probe observed exactly that silent drop.

## What works

- `customWorkLateLiabilityCents` validates inputs and returns `0` for `daysLate === 0`, otherwise `round(promised × (0.25 + 0.1 × min(daysLate,10)))` where `promised = rate × units` (`src/farmbench/engine/ancillary-income.ts:139-153`). It is called at `finance.ts:1900-1903` with the offer's (or caller's) rate/units. [[lat.md/enterprise-economics#Ancillary income]]
- A positive liability reduces `netCents = marginCents − liabilityCents` (`:1912`) and is posted as a `losses` debit (`:1993-2001`), alongside the cash credit/debit from net (`:1931-1947`) and the `custom_work` income credit (`:1984-1992`). `tests/unit/engine/wave-i-certifications-programs.test.ts:428-435` asserts `liabilityCents:900` on a two-day-late 2,000-cent offer and `accountBalanceCents(ledger,'losses') === 900`.
- Late/failed work must name a real neighbour: `clientId` is validated against `state.neighbours` before any posting (`:1877-1899`), returning `UNKNOWN_NEIGHBOUR` otherwise (tested at `wave-i-certifications-programs.test.ts:422-427`). This prevents anonymous penalty avoidance.
- The loss is permanent, not rolled back: `tests/unit/tools/tier0-money-exploits.test.ts:62-75` proves a cost-heavy job leaves cash lower and the ledger balanced. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## What is broken or missing for an AI agent

- **F-02 — cap exhaustion cancels the penalty.** `liabilityCents = Math.min(recordedCents, customWorkLateLiabilityCents(...))` (`:1900-1903`), so when `recordedCents === 0` the claim is 0. With no costs, the early return at `:1913-1929` fires and returns `OK` **before** the standing block at `:2047-2056`. Probe: after the morning cap was consumed, a second call with `offerId:'OFFER-A', daysLate:2, clientId:'neighbour:neighbour-hansen'` returned `grossCents:1000, recordedCents:0, netCents:0` with **no** `liabilityCents` and **no** `standingHit` field, and the neighbour reputation stayed at score 50. A late or failed job is therefore free once the cap is full — the exact behaviour the module doc says the liability exists to prevent (`ancillary-income.ts:132-137`). [[lat.md/community-welfare#Community standing]]
- **Liability is bounded by earned income, not promised value.** Even with cap headroom, `min(recordedCents, claim)` (`:1900-1903`) means a heavily capped job can never owe more than its truncated income; a 100,000-cent promised job capped to 6,000 cents can owe at most 6,000, not the 25%+ promised claim the helper computes. The helper's own output is silently discarded above the cap.
- **Liability and standing are keyed to the same client but use different seams.** The `clientId` is validated as a neighbour id (`:1882-1899`) yet `adjustReputation` writes counterparty reputation (`:2050-2055`); community neighbour standing (`community.ts#adjustNeighbourStanding:220`) is never touched (see stage 6).
- **No observable late-job register.** Nothing records which offers are outstanding, their due windows or accumulated days late; `daysLate` and `completed` are caller arguments (`:1872-1876`), so an agent can underreport lateness and receive a smaller hit with no cross-check against the job's booking date.

## How to fix

1. Move the liability and standing computation above the early return at `:1913`, and compute liability from promised value rather than `min(recordedCents, ...)`; settle it as a standalone `losses` debit even when no income is payable in that phase.
2. Track each posted offer's accept day and due window on the typed custom-offer seam (stage 2), and derive `daysLate`/`completed` from state rather than caller input; reject mismatches.
3. Keep the `UNKNOWN_NEIGHBOUR` guard and route the standing effect to both the counterparty reputation used in sale pricing and the neighbour standing used by community tools.

## Evidence

Source-verified: `src/farmbench/engine/ancillary-income.ts:132-153`; `src/farmbench/tools/registry/finance.ts:1872-1899,1900-1913,1931-2001,2047-2056`; `src/farmbench/engine/community.ts:220`; `tests/unit/engine/wave-i-certifications-programs.test.ts:422-435`; `tests/unit/tools/tier0-money-exploits.test.ts:62-75`. Seed-1 probe (ran): with cap exhausted, the late call returned no liability/standing fields and neighbour reputation stayed at 50. [[lat.md/enterprise-economics#Ancillary income]] [[lat.md/community-welfare#Community standing]]
