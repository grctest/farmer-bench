# Stage 09 — Profit, invariants and repeatability — power export meter

Gate classification: **Technical pass / economics not established**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: meter and sequence persist across ticks/year | `engine/power-system.ts:369-410,545-584` |
| source-verified: ledger/invariant/NAV chain survives boundary | `engine/tick.ts#runTick`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts:757,1484`; `engine/state/invariants.ts` |
| source-verified: fresh credit settles in-year; completed credit does not | `engine/power-system.ts:501-521` |
| source-derived arithmetic: credit = kWh × 0.5 × 8¢ | `engine/diversified-enterprises.ts:816`; `engine/power-system.ts:48,459` |
| source-verified: power-availability NAV factor neutral, no exporter producer | `engine/scoring.ts:913` |

## Full implementation trace

**Public tool/action.** `settle_energy_contracts` → `sell_power_export`/`settle_power_export`, repeated per season.

**Registration/availability.** Same gates each year; fresh metered credits produce a new sequence that is settleable even within the same year.

**Handler → engine mutation.** Settlement consumes the balance, accumulates `exportedKwh` and `exportCreditTotalCents`, and stamps the year/day. A second season's settlement history persists in those fields; the meter starts empty and must be re-credited by a new site settlement.

**Scheduler/Night.** Tick/ledger/NAV/invariant chain applies; no year reset of totals.

**Persisted state/invariants.** Integer kWh/cents; one posting per credit sequence.

**Observation/alert.** Status and observation expose balance and credit; disclosure defects F-PE-01/F-PE-02 remain caveats.

**Ledger/NAV/settlement.** Cash posts once per sequence; the optional availability factor contributes no export cash and is documented as neutral.

## Conclusion

Technical repeatability is supported by the sequence guard and persisted totals; economic viability is not established by source arithmetic alone and no fixed-seed season was probed. Evidence class: **source-verified** (arithmetic), **runtime-probed: none**.
