# Stage 3: Stocking and care

Stock fingerlings once and manage water/health through the grow-out.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `stock_fish_pond`, `manage_fish_pond action=care/aerate/treat/repair`. |
| Schema | `pondId`, positive integer `fingerlings`; action discriminator. |
| Registration/availability | `crop-animal-expansion.ts:553`, `:742`; phase `M/A/E`. |
| Handler | `stockFishPond` (`animal-enterprises.ts:1222`), `careForFishPond` (`:1469`). |
| Engine mutation | fingerlings, costs, health/oxygen/disease/structure condition. |
| Scheduler/Night caller | health/mortality applied in `advanceAquacultureNight`. |
| Persisted state/invariants | pond fields; per-acre cap `MAX_FINGERLINGS_PER_ACRE=500`. |
| Observation/alert | care-due, oxygen, disease alerts (`observe-alerts.ts:1823-1856`). |
| Ledger/NAV | stocking cost `fingerlings * (200 + feed)` (`:1253-1254`); pond asset. |
| Source symbol | `src/farmbench/engine/animal-enterprises.ts#stockFishPond` (1222). |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: integer fingerlings.
2. Registration: single each.
3. Availability: phase-based.
4. Handler: rejects unknown pond, double stocking, out-of-season (`OUT_OF_SEASON`, days 60-330) (`1232-1241`), non-positive/non-integer, cap exceed, insufficient cash (enabling `borrow_operating_line`).
5. Engine mutation: pond set to stocked; ledger debit.
6. Night: care buffers mortality.
7. Invariants: cap and growth days validated.
8. Observation: enabling actions disclosed.
9. Ledger: one debit.
10. Evidence: source-verified.

Minor: `FINGERLING_CAP_EXCEEDED` points to `build_fish_pond` (`1250`) rather than telling the agent to reduce fingerlings.

## Verdict

Fully functional in source. Runtime not re-probed.
