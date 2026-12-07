# Stage 7 — Profit

Does a fixed-seed 365-day year reward aligning hives to bloom windows and punish mowing blooming nectar, or is the calendar inert?

Verdict: **Not verifiable without a runtime probe; source arithmetic shows the calendar is consequential.** Evidence class: source-verified arithmetic; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | N/A | — |
| Registration/availability | Live | All multipliers are on the nightly path. |
| Handler | Live | `src/farmbench/engine/bees.ts:1187-1223`. |
| Engine mutation | Live | Nectar → honey → harvest lot. |
| Scheduler/Night caller | Live | 365-day tick. |
| Persisted state/invariants | Live | Colony + inventory. |
| Observation/alert | Live | Bloom alerts and per-field nectar window. |
| Ledger/NAV | Live | Harvest lot value and colony value. |

## Source arithmetic

Per colony-phase nectar multiplier across the lens combinations:

| Situation | Multiplier |
|---|---|
| Bloom crop, in calendar, `near_bloom` | `1.25 × 1 × 1.15 = 1.4375` |
| Bloom crop, in calendar, `yard` | `1.25 × 1 = 1.25` |
| Bloom crop, out of calendar | `1.25 × 0.55 = 0.6875` |
| Between blooms (stand, not flowering) | `1 × 1 = 1` |
| Cut within 45 days | `0.3 × (calendar) × placement` |

Because honey accrues from this multiplier every phase, aligning to bloom windows and avoiding a bloom-window mow is strictly better in the model. The calendar is not inert.

## Why the profit stage is not verifiable here

- Confirming realized season profit requires running the dispatcher for 365 days at seed 42, which this audit is not authorized to do (no runtime probe).
- Source arithmetic can prove the ordering of multipliers but cannot prove the dispatcher path yields a profitable year once costs (feed, labour, winter loss, storage) are included.
- The fixed setup is recorded for a future probe: seed 42, current ruleset, "standard diversified farm", 365 days.
