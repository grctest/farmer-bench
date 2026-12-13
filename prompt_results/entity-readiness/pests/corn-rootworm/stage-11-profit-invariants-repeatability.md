# Stage 11 - Profit, invariants and repeatability

Question: reconcile a fixed-seed 365-day season through scouting, treatment cost and saved loss, repeat a second season, and report support and economics separately.

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Settled | loss and cost reach the lot/ledger | `src/farmbench/engine/crop-completion-harvest.ts:445-449,1251-1286`; spray ledger | source-verified | pass |
| Invariants | `assertStateInvariants` covers stands, resistance stamps, work orders | `src/farmbench/engine/state/invariants.ts` (wildlife block at `invariants-extra.ts:549-578`; resistance check `invariants.ts:645`) | source-verified | pass |
| Repeatable | resistance replays across years; rotation/history persists | `src/farmbench/engine/agronomy.ts:620-730`; field history consumers | source-verified | pass structurally |
| Economical | fixed-seed reconciliation | not run | not runtime-probed | **not established** |

## Source arithmetic (seed-independent)

- Rootworm live pressure is ~0.33 at full degree-day share, so `pestQuality` ~0.67 while `pestQualityFloor(corn_rootworm)` = 0.75; the floor dominates, i.e. the profile's 25% max-loss constant sets the ceiling rather than the degree-day pressure.
- Corn pest sensitivity is 0.15 (`src/farmbench/engine/phenology.ts:795`), so a full season at the floor costs at most `1 - 0.75^0.15 = 4.2%` of yield (~4,200 c/acre at 100,000):
  - a 2,600 c/acre-labeled spray can be economically justified at that bound, but the actual season average depends on how many days the floor applies and on the shared disease pressure in the same quality channel;
  - the harvest `pestValueFactor` can add an unrelated penalty (WLD-CRW-M1), so a reported net can be wrong in either direction.
- One seed cannot establish entity profitability; the prompt says so explicitly.

## Verdict

Technical support: **supported with defects**. Economic result: **not established** - plausible positive at the upper bound, but no run and the settlement attribution defect remains.
