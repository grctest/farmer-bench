# Stage 08 — Failure modes and recovery — power export meter

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: no meter → `NO_POWER_EXPORT` + `settle_energy_contracts` | `engine/power-system.ts:522-531` |
| source-verified: caller kWh/price ignored and echoed | `tools/registry/diversification.ts:254-258,318-322` |
| source-verified: duplicate → `ALREADY_SETTLED` | `engine/power-system.ts:503-521` |
| source-verified: grid outage → `GRID_DOWN`/`PRECONDITION_FAILED`, meter intact | `engine/power-system.ts:490-500`; `diversification.ts:291-294,347-349` |
| source-verified: lien → `SALE_REQUIRES_LIEN_RELEASE` | `diversification.ts:259-271,323-330` |

## Full implementation trace

**Public tool/action.** `settle_energy_contracts`, `sell_power_export`, `settle_power_export`, `get_power_status`.

**Registration/availability.** All guards run before any ledger write; failed settlement returns incoming `state`.

**Handler → engine mutation.** No meter returns `NO_POWER_EXPORT` naming the enabling tool. Caller-supplied `priceCents`/`tariffCentsPerKwh`/`exportKwh` are filtered and reported in `ignoredArgs`. A repeated settlement on the same credit sequence returns `ALREADY_SETTLED`. Grid-down returns `GRID_DOWN` with the balance intact. Lien-block returns `SALE_REQUIRES_LIEN_RELEASE` with the lien block data. Every path leaves state unchanged and exposes a next tool.

**Scheduler/Night.** No asynchronous minting; retry after the gate is satisfied works.

**Persisted state/invariants.** No cash or meter mutation on rejection; integer state preserved.

**Observation/alert.** Codes are specific and non-destructive; enabling tools disclosed.

**Ledger/NAV/settlement.** No posting on any rejection path.

## Conclusion

All enumerated failure modes fail safely and are recoverable without minting cash. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
