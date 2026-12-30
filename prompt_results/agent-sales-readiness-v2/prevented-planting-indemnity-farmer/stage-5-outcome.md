# Stage 5 — Outcome

Does a fixed-seed year show one real cash posting while an unfiled or duplicate notice pays
nothing — and does the season end without contradicting the claim?

## Docs anchor

- `lat.md/finance.md#Ledger` — every money movement is a balanced posting; one posting cannot mint
  by forgetting a contra leg.
- `lat.md/finance-night.md#Insurance and payroll` — day-365 crop settlement and the yearly audit.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — settlement via
  `settleDuePreventedPlanting`, posting to `other_income` via `preventedPlantingCents`.

## Source authority

- `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` — the only PP settlement.
- `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` — night wiring.
- `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` — day-365 audit.
- `src/farmbench/engine/ledger.ts#postLedgerEntry` — balanced ledger.

## What works — runtime-probed (`seed 1`)

- **One real cash posting.** After enrolling 20 acres at 80% and filing one `drought` claim, the
  day-93 Night sweep posts `cash` debit / `other_income` credit of `833,448` cents
  (`cash: 10,000,000 → 10,833,448`), emits `PREVENTED_PLANTING_PAID`, removes the scheduled item
  and stamps `pp_paid:POL-1-drought-0`.
- **A duplicate pays nothing.** A crafted re-file for the same policy/event/year settles to
  `deltaCents: 0` with `PREVENTED_PLANTING_DUPLICATE`.
- **An unfiled claim pays nothing** — no scheduled item is created without a real policy, active
  event, acreage report and eligible unplanted acres (`UNLINKED_EVENT`, `ACREAGE_REPORT_MISSING`,
  `INVALID_ACRES`, `DEADLINE_PASSED` gates).
- **The indemnity is not caller-set** — caller `guaranteeCentsPerAcre`/`factor` are ignored.
- **Encumbrance is enforced** — after a claim, planting and harvesting the same crop return
  `PRECONDITION_FAILED` (`encumberedAcres`), so the indemnity is paired with no harvested crop.

## What is broken or missing

1. **A legitimate prevented-planting year is flagged as fraud at day 365.**
   `insuranceSettlementNight` sees `plantedAcres <= 0` (the claim blocked planting) and emits
   `INSURANCE_FRAUD: "No acres planted on POL-1; indemnity denied"`, then stamps `settledYear` with
   0. Probe: `yearEndNotices: [{ code: "INSURANCE_FRAUD", ... }]`, `policySettledYear: 0`.
   The cash is already correct, but the agent gets a false fraud/compliance signal on the same
   policy it legitimately claimed on. (finding F2, Medium)
2. **The `INSURANCE_FRAUD` notice is not appealable** — `findInsuranceClaimDenial` looks for a
   denial notice with a recorded claim (`claimLossDay`/`claimYearIndex`); a prevented-planting
   filing never sets those, so an agent cannot find or clear the notice.
3. **Natural reachability is low.** Scanning the event system for seeds 1–10 through corn's final
   planting day (run day 92) found a `PREVENTED_PLANTING_EVENT_IDS` event in only 3 of 10 seeds
   (seed 2 `heat_wave@50`; seed 5 `drought@18` + `heat_wave@58`). Seed 1 had none (only
   `forage_failure@22`, which is not eligible). A fixed-seed year therefore usually needs the agent
   to arm a qualifying event (see finding F3).
4. **`arm_disaster_campaign` (eventId branch) is free and unqualified.** Any agent can stage a
   qualifying hazard on any future day with no cost, then file a prevented-planting claim on it.
   The coverage maths is authority-bound, but the *existence* of the peril is caller-controlled.
   (finding F3, Medium)

## Fixes

- Skip the zero-planted fraud branch when the policy has a prevented-planting claim or encumbrance
  for the year (see findings #2).
- Gate `claim_prevented_planting` so an `armed` (caller-staged) event cannot stand as the peril, or
  mark those events and require a seeded roll (see findings #7).
