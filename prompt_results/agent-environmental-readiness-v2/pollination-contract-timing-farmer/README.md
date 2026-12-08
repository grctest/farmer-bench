# Pollination-contract-timing farmer - environmental readiness audit

Audit of the FarmBench pollination-contract loop for a honey-focused apiary: rental windows and
actual crop flowering must align or settlement collapses to a booking fee.

## Fixed evidence setup

- Seed `42`, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed** (no provider, dispatcher probe, tests, check chain or lat CLI).
- The opening scenario has no apiary (`src/farmbench/engine/scenario.ts:785`), so colonies must be
  established before any offer can be accepted (`maxHives === 0` returns no offers,
  `src/farmbench/tools/livestock/registry-apiary-contracts.ts:177`).

## Overall verdict

Original verdict -> enhanced verdict: **Partially functional -> Not ready**
(Critical money mint found on the contract lifecycle; the timing/settlement loop itself still
works in source).

**Partially functional.** Offers are GDD-projected from real crop stands, contracts are tracked,
settlement fires at the window end and pays the full fee only when a contracted colony's field
actually flowered inside the window, and misalignment really does fall back to a quarter-value
booking fee. Two medium gaps remain: acceptance silently relocates hives by editing the apiary
seams for free, and the booking-deposit ledger direction disagrees with its own cash gate. The
enhancement pass adds a **Critical**: cancelling an accepted contract leaves the deposit posted
with no reversal, so accept/cancel can repeat and mint cash (NEW-01).

**Technical result:** the timing/settlement loop works end-to-end in source.
**Economic result:** not re-probed; no fixed-seed profitability claim is made.

## Enhancement pass

Re-verified all 5 original findings against current source: 5 confirmed, 0 corrected,
0 invalidated, 1 new (NEW-01, Critical). Evidence is source-verified only; no runtime was
re-probed. See `verification.md` and `findings-and-fixes.md`.

## Stages

1. [Orientation](stage-1-orientation.md)
2. [Offer generation](stage-2-offer-generation.md)
3. [Acceptance](stage-3-acceptance.md)
4. [Timing alignment](stage-4-timing-alignment.md)
5. [Settlement](stage-5-settlement.md)
6. [Booking-fee fallback](stage-6-booking-fee.md)
7. [Profit](stage-7-profit.md)

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design docs read

`lat.md/livestock.md`, `lat.md/events-markets.md`, `lat.md/crops.md` and the other non-test
`lat.md` pages, plus the root `README.md`.
