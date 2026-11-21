# Stage 5 — Revenue

This stage covers recording ancillary/custom-work income: offers, `customWorkMarginCents`, per-phase caps, dominance guard, `ownerHourConflict`, and `customWorkLateLiabilityCents`. Intent is in `lat.md/enterprise-economics.md#Ancillary income` and `lat.md/finance.md#Ledger`.

## Intended behavior

- Ancillary income is capped per phase, cannot dominate the score, consumes owner hours, and carries a liability when a custom job is late; every posting is balanced and real (`lat.md/enterprise-economics.md#Ancillary income`:7-11).
- `record_ancillary_income` should post the real cash movement even when capped or loss-making, returning `OK` with the capped amount in data rather than failing (same doc, line 11).

## What works now

- **`post_custom_offer` creates a real offer seam.** It validates `offerId`/`rateCents`/`units`, writes `custom_offer:<id>:<rate>:<units>:<licenceRequired>` into `programsState.applications` and can grant `custom_work_licence` in the same call (`src/farmbench/tools/registry/finance.ts#post_custom_offer`:1759-1808). Probe: posting `job1` at 100¢×50 succeeded.
- **Settlement is honest and capped cumulatively.** `record_ancillary_income` (`finance.ts#record_ancillary_income`:1812) enforces `offerId`/`NO_OFFER`/`LICENCE_REQUIRED` when offers exist (`:1823-1883`), computes gross via `ancillaryIncomeCents` (`:1924-1929`), and caps against `phaseAncillaryCapCents` with `capPhase`/`capDay`/`capYearIndex`/`recordedThisPhaseCents` (`:1933-1948`). Probe: 5,000¢ then 8,000¢-gross job in the same morning recorded 5,000 + 1,000 = 6,000¢; a second phase allowed a fresh 8,000¢ (capped to 8,000 within the 9,000¢ afternoon cap). Balanced `postLedgerEntry` postings move `cash`, `custom_work`, `fuel`/`labor`/`repairs`/`contractor_expense` and `losses` (`:2025-2097`); cash always equals `accountBalanceCents(ledger,'cash')` (`:2104-2109`). Capped/loss/negative-margin jobs return `OK` (F1, F15, F16 FIXED; F3a FIXED).
- **Dominance guard now blocks and notifies.** `ancillaryDominanceGuard` (`src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard`:174) produces `dominanceTripped`; with `remainingCap === 0` the tool sets `dominanceBlocked`, records 0 and emits `NOTICE-ANCILLARY-DOMINANCE-*` (finance.ts:1944-1948, 2111-2128). So repeated cap-hitting work earns nothing rather than only being reported (F3b FIXED).
- **Late liability and margin are wired.** `customWorkLateLiabilityCents` (`ancillary-income.ts`:139) is clamped to `recordedCents` and posted as `losses` (finance.ts:1995-1998, 2088-2096); probe: 4,000¢ job, `daysLate:3` → `liabilityCents:2200`, net 1,800¢. `customWorkMarginCents` (`ancillary-income.ts#customWorkMarginCents`:119) now supplies the payout margin (finance.ts:1999-2007) (F4, N3 FIXED).
- **Client validation works.** For `daysLate>0 || completed===false`, `clientId` must match a real `state.neighbours` id; a bogus id returned `UNKNOWN_NEIGHBOUR` and a valid `neighbour-hansen` produced a `standingHit:15` reputation change (finance.ts:1972-1994, 2142-2151) (F14 FIXED).
- `customWorkStandingHit` and reputation deltas are returned in `data` (finance.ts:2166).

## What is broken or missing now

- **Owner-hour conflict is skippable (NEW-1, High).** The guard at finance.ts:1906-1917 only runs when `(input['ownerHours'] !== undefined || offFarmHours > 0 || !ownerAvailable)`. Omitting `ownerHours` with `offFarmHours=0` and an available owner bypasses it: a probe of `record_ancillary_income({rateCents:1000, units:8})` (8,000¢ gross) recorded 6,000¢ with **no** `CAPACITY_EXCEEDED`, while the same call with `ownerHours:20` correctly returned `CAPACITY_EXCEEDED` (available 12). The trade-off documented in `lat.md/enterprise-economics.md#Ancillary income` is therefore opt-in. `OWNER_ANCILLARY_HOURS_AVAILABLE = 12` is hard-coded at finance.ts:100.
- **The offer table does not model real demand.** With no offers posted, rate/units still come from caller arguments (finance.ts:1884-1886); `post_custom_offer` lets the same agent author and settle its own rate. The v1/v2 "no writer" dead-code bug is fixed, but the business still has no externally-generated jobs (F2 PARTIAL, F9).
- **The tool description is stale (NEW-5, Low).** `record_ancillary_income` claims "calls without a rate/unit offer return NO_OFFER" (finance.ts:1816-1817), but an empty offer table plus caller-supplied rate/units settles successfully (probe: the `UNKNOWN_NEIGHBOUR` test got past the offer check with no posted offers).
- **Stale unwired marker (NEW-4, Low).** `src/farmbench/engine/ancillary-income.ts:1` still says `// @intentional-unwired: gross math is shared ... other helpers in this module are public API only.` even though `ownerHourConflict`, `offFarmWageCents`, `customWorkLateLiabilityCents`, `customWorkMarginCents` and `ancillaryDominanceGuard` are now called by the tool.
- **Dominance guard equals the cap.** `ancillaryDominanceGuard` only tests `grossCents >= phaseCap`, and `dominanceBlocked` further requires `remainingCap === 0`, so the guard adds a notice and a zero-payout step but no independent dominance threshold. That is defensible (the cap is the guard) but worth stating explicitly.

## Exact fixes

1. Make the owner-hour check unconditional: derive `ownerHours` from `units + offFarmHours` (or a published per-unit hours table) and reject/scale with `ownerHourConflict` before gross is computed; only allow an explicit `ownerHours` override within `[0,12]` (finance.ts:1906-1917).
2. Seed neighbour-authored offers (or require an accepted `quote_custom_job` id) and delete the caller rate/units fallback at finance.ts:1884-1886; make `offerId` required in the schema (F2/F9, NEW-5).
3. Correct the `record_ancillary_income` description to match handler behavior (finance.ts:1816-1817) and remove the stale marker at `ancillary-income.ts:1` (NEW-4, NEW-5).
4. If a distinct dominance threshold is intended, add it as a published constant and call it in `record_ancillary_income`; otherwise document that the per-phase cap *is* the dominance guard.
