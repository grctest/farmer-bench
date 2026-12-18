# Stage 5 — Capped settlement

**Question.** Does a capped-but-accepted call still post real cash/receivables
rather than zero or a notice?

## Source evidence (source-verified)

**Path A — `record_ancillary_income`** (`src/farmbench/tools/registry/finance.ts`):

- `marginCents = customWorkMarginCents({ rateCents: 1, units: recordedCents,
  fuelCents, laborCents, wearCents, travelCents })` (3047–3054) →
  `netCents = marginCents - liabilityCents` (3055).
- Ledger entries (3078–3150): debit `cash` by `netCents` when positive (credit
  when negative), debit cost accounts `fuel`/`labor`/`repairs`/
  `contractor_expense`, credit `custom_work` by `recordedCents`, debit `losses`
  by liability.
- `postLedgerEntry` (3151–3157) with `finance.cashCents` recomputed from
  `accountBalanceCents(ledger, 'cash')` (3158–3163).
- A partial cap therefore posts `recordedCents` to `custom_work` and
  `netCents` to cash; `cappedCents = grossCents - recordedCents` (3221).

**Path B — `acceptCustomJob`** (`src/farmbench/engine/custom-job-market.ts`):

- `revenueCents = min(capped.incomeCents, seasonAncillaryRemainingCents(...))`
  (~407–411); `netCents = max(0, revenueCents - liabilityCents)` (420).
- Ledger (428–457): debit `cash` and credit `custom_work` by `netCents`;
  `postLedgerEntry` at 494–499 and `cashCents` from ledger at 513–516.
- Returns `OK` with `grossCents: capped.incomeCents`, `cappedCents`, `netCents`
  (524–541).

## What works

- **Capped-but-accepted posts real cash on both live paths.** The partial cap
  is a real mutation: balanced double-entry posting, `custom_work` income
  credit, `cash` debit, ledger-derived cash. This is the central guarantee of
  the lens and it holds.
- Work evidence and owner hours gate the legacy path
  (`completedHarvestWorkEvidence`, finance.ts 196–224; `ownerHourConflict` at
  2900–2911); the custom-job path derives owner hours unconditionally
  (custom-job-market.ts ~360–387).
- Once-keys prevent double settlement (`postingOnceKey`, finance.ts
  2950–2987; `acceptedOfferIds`, custom-job-market.ts 459–520).

## What is broken / missing for an AI agent

- At **zero** phase/season headroom, `recordedCents === 0` and with no costs the
  handler returns `OK` with no ledger entry (finance.ts 3056–3077). The current
  code now discloses `cappedCents`, `dominanceTripped`, `dominanceBlocked`,
  `remainingPhaseCapCents` and `remainingSeasonCapCents` in `data`, so it is
  **not silent** — the prior report's "silent no-op" severity is reduced, but
  there is still no distinct result code for "accepted, nothing payable".
- A cost-only variant (recordedCents 0, costs > 0) still posts debits with no
  income credit; that is economically honest (work done costs money) but an
  agent farming the cap can lose cash after the ceiling is reached.
- `acceptCustomJob` records net (post-liability) cents as the settled `revenueCents`,
  so season headroom consumption differs from the legacy path (see stage 4).

## How to fix

Add a success-classified informational code (e.g. `CAP_REACHED`, status `ok` so
it cannot accrue a strike) with `enablingTool` pointing to the next interactive
phase; keep the rich cap data. Unify season accounting on capped gross.

**Runtime note.** Not re-probed; static symbol/caller chain only.
