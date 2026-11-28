# Stage 4 — Scheduling, capacity and intake limits

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `FOOD_BANK_DAILY_INTAKE_CAP_UNITS = 1000` | `src/farmbench/engine/state/community-state.ts` | source-verified |
| Product capacity check | `src/farmbench/tools/registry/community.ts:1251-1265` | source-verified |
| Cash branch passes `unitsConsumed: 0` | `src/farmbench/tools/registry/community.ts:1355-1363` | source-verified |
| Night restores intake | `src/farmbench/engine/community.ts#resetFoodBankIntake` (`:279-295`) | source-verified |
| Integer/conserved quantities | `src/farmbench/tools/registry/community.ts:1215-1238,1281-1296` | source-verified |

## Complete trace

- Product donations enforce day/phase/remaining capacity; `resetFoodBankIntake` restores the published cap at Night while keeping receipts/points.
- Cash donations bypass capacity accounting (FB-02).
- Transfer id derived from clock/neighbour/source lot, not quantity/amount — replay-safe.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Bounded intake — yes for product, no for cash (FB-02). Integer/conserved lots — yes. Replay — guarded. Intake survives Night — yes.

## Findings raised here

- FB-02 (Medium).
