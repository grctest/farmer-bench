# Stage 9: Operating cost and labour

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | build reports owner hours; `flowerEnterpriseObservation` publishes cooler cost |
| Reachable | PASS | market Night system calls the cost poster; build debits capital once |
| Executed | PASS | once-keyed `postLedgerEntry` debits `utilities` + `storage`, credits `cash` |
| Effective | PASS | energy scales with persisted temperature, handling with RH |
| Observable and recoverable | PARTIAL | cost is observable in the enterprise budget but cannot be reduced by an agent setpoint |
| Settled and durable | PASS | once key `flower-cooler-operating:<id>:<year>:<day>` prevents replay double-charge |
| Repeatable and economical | PARTIAL | cost posts even when empty/failed; no fixed-seed reconciliation |

## Trace

- **Cost authority:** `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerOperatingCostCents` (lines ~644–674) computes `temperatureLoad = clamp(1 + (10 - tempC)*0.1, 0.5, 3)` and `humidityLoad = clamp(1 + (rh - 80)/100, 0.5, 2)`, then `energyCents = max(1, round(900 × temperatureLoad))`, `handlingCents = max(1, round(200 × humidityLoad))`. At build setpoints: 1,485c + 225c = 1,710c/day.
- **Live caller:** `#postFlowerCoolerOperatingCost` (line ~683) is called by `src/farmbench/engine/market-system.ts#createMarketSystem` at `phase === 'night'` (line ~551), i.e. every Night tick through `runTick`. It loops all bunch-capacity structures, skips only when the once key already exists, and posts one balanced entry per structure: `utilities` debit (energy), `storage` debit (handling), `cash` credit (total), memo prefix `Flower cooler `.
- **Capital:** `#buildFlowerCoolerStructure` posts 400,000c once; the handler adds 24 owner hours to `workedHoursToday` when no contractor is named (`structures.ts#build_structure` lines ~412–427).
- **Budget/scoring:** `src/farmbench/engine/flower-enterprise.ts#coolerPostings` matches `Build flower cooler`/`Flower cooler ` memo prefixes, sums the `cash` credit legs, allocates the shared pool across flower crops by bunch activity, and publishes `coolerCents` in `flowerEnterpriseObservation`; `scoreFarmRun` reads ledger cash/profit, so the debits reach the net-margin picture. No caller price/cost key is honoured.
- **Defect:** the poster does not check load or `flowerCoolingGate`; an empty or failed cooler still posts 1,710c/day (FC3-COST-ALWAYS). The agent cannot change setpoints to trade cost against grade (FC3-FIXED-SETPOINTS).

## Entity-specific checks

- Energy/handling posted through `postLedgerEntry` from persisted state: **yes** (source-verified).
- Recurs on live Night ticks: **yes** (source-verified).
- `scoreFarmRun` includes cost in net margin: **yes** via ledger (source-verified).
- Caller cannot supply a zero-cost/free-cooling label: **yes** (source-verified).
- Cost only when cooling is delivered: **no** (FC3-COST-ALWAYS).

## Findings

- FC3-COST-ALWAYS (Medium), FC3-FIXED-SETPOINTS (Medium). See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
