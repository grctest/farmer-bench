# 57-7 Profit

Gate verdict: **Technical money path source-traced; economic viability NOT established** — and the stage-2 units defect means a guide-following agent with a custom target can be systematically mis-priced, so persona profitability claims would be unsound even with a probe until SP-57-U1 is fixed.

| Flow | Settlement | Ledger/NAV | File:symbol | Evidence class | Verdict |
|---|---|---|---|---|---|
| seed | inventory lot value at bind, else variety flat / provisional 10%-of-gross × populationFactor | `seed` debit / `inventory`→`cash` credit at bind only | `registry-work-order-planting.ts:385-494,1438-1494` | source-verified | Pass (source) |
| machine/operator time, fuel/wear | scheduler completion charges per-operation fuel/wear from bound machine state; operator hours accrue to pay Nightly | wear condition↓, fuel↓, wages payable→payroll | scheduler + `createLaborSystem` hours (`labor-system.ts:884-921`) | source-verified | Pass (source) |
| establishment loss | seedbed/population/setup factors reduce yieldPotential (persisted) → harvest quantity & NAV | no separate "loss" posting; opportunity cost in output | `crop-completion.ts:978-1019` | source-verified | Effective, mis-priced when SP-57-U1 triggers |
| threats/replant | frost/crusting Night losses; replant requires new seed+order (charged at bind) | failed stand value 0 | `agronomy.ts` Night; planting `:612-651` | source-verified | Pass (source) |
| yield/NAV | harvest grading from persisted potential; `computeNav` growing bucket + cash | `computeNav:782` | source-verified | Pass (source) |

Repeat cycle: plant→stand→(threat)→harvest→next season reuses same orders; year-boundary ordinals absolute. Guard paths (traffic, cold seedbed zero-yield refusal `:1228-1242`, plow-required) fail without charging.

Economics separation: (Technical) costs post once at bind/completion/payroll on traced paths. (Economic) **Not established**: guide-following custom-target plantings on bu/lb crops pay a spurious ~54% potential penalty (stage 2 arithmetic, source-derived), so even a profitable probe on seeds/ac crops would not generalise. Do not claim persona profitability.
