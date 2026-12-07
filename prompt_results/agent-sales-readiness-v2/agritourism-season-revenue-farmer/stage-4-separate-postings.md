# Stage 4 — Separate postings

Do owner-hour conflict and the balanced labour posting settle separately from the revenue?

**Result: partially functional.**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Revenue posts cash debit / `other_income` credit | `hostAgritourism` revenue ledger | src/farmbench/engine/diversified-enterprises.ts:511-523 | source-verified |
| Labour posts `custom_work` debit / cash credit separately | labour ledger | src/farmbench/engine/diversified-enterprises.ts:524-536 | source-verified |
| Labour cost is minutes × published hourly rate | labour cost | src/farmbench/engine/diversified-enterprises.ts:505-507 | source-verified |
| Agritourism owner-hour cap is a private 8h/day across events | `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY` | src/farmbench/engine/diversified-enterprises.ts:266, 471-496 | source-verified |
| `ownerHourConflict` is used by off-farm/custom-work paths only | call sites | src/farmbench/engine/custom-job-market.ts:381; src/farmbench/tools/registry/finance.ts:2545 | source-verified |
| `hostAgritourism` does not call `ownerHourConflict` | no reference in diversified-enterprises.ts | src/farmbench/engine/diversified-enterprises.ts:434-568 | source-verified |

## Trace notes

Revenue and labour are genuinely separate, balanced postings. But the prompt's premise that `ownerHourConflict` backs agritourism is stale: `hostAgritourism` recomputes owner hours inline and caps only agritourism events at 8h/day, with no reconciliation against the scheduler's owner-hour budget or other owner tasks. The `ownerHourConflict` helper is used elsewhere (off-farm job acceptance). See F66-2.
