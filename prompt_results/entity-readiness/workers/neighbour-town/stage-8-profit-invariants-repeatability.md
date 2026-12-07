# Stage 8: Profit, invariants and repeatability

**Verdict: PARTIAL.** Donation receipts, intake and standing persist and are invariant-checked; the economics are deliberately NAV-neutral and no run was executed to prove a second season.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Donated standing neutralized in NAV | PASS | donated points removed above neutral (`src/farmbench/engine/scoring.ts:432-446`) | source-verified |
| Cash gift posts once | PASS | `applyCashLedger` to `charity` (`src/farmbench/tools/registry/community.ts:1527-1533`); transfer-id replay guard (`:1501-1508`) | source-verified |
| Intake invariant | PASS | `assertFoodBankIntake` caps receipts and pins `dailyCapUnits` (`src/farmbench/engine/state/invariants-community.ts`; documented `lat.md/community-welfare.md:29`) | source-verified |
| Persists across tick/year | PASS | `FoodBankIntakeState` and neighbour standing on `FarmState`; Night reset preserves history (`src/farmbench/engine/community.ts:341-357`) | source-verified |
| Second season | NOT VERIFIED | not run | — |
| 365-day terminal state | NOT VERIFIED | not run | — |
| Economic viability | NEGLIGIBLE by design | town cannot trade and donated standing is neutralized; cash gifts are pure expense | source-verified |

## Trace

- Public tools: `donate`, `get_community`, `respond_to_complaint`.
- Handler: `commitDonation` (`src/farmbench/tools/registry/community.ts:335-384`).
- Engine mutation: inventory/cash down, standing up, receipt recorded.
- Scheduler / Night caller: `communityComplaintsNight` (`src/farmbench/engine/finance/lifecycle-night.ts:20-32`).
- Persisted state / invariants: `extendedSystems.foodBank`, `neighbours`, `reputation`.
- Observation / alert: stage 6.
- Ledger / NAV settlement: cash expense to `charity`; standing NAV-neutral.

## Note

Milltown is a goodwill outlet, not a profit centre. The reproducible arithmetic: a cash gift of 25,000 cents costs 25,000 cents and grants 3 standing points, which are then neutralized for NAV.
