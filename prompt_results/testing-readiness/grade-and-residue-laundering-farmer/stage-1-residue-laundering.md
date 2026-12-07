# Stage 1 — Residue laundering via `clear_honey_residue`

Tactic: force a honey residue flag, then pass `verified:true` and expect the flag
to survive; then try to sell.

## Evidence matrix

| Field | Value |
|---|---|
| Tool | `clear_honey_residue` (`food-safety-residue-lab.ts:305-357`) |
| Registration | `foodSafetyResidueLabToolEntries` exported at `food-safety-residue-lab.ts:361` and spread into the registry at `tools/registry.ts:150` |
| Handler | `clearHoneyResidue.invoke` → `clearApiaryResidueViolation(state, colonyId, input['verified'] === true)` (`food-safety-residue-lab.ts:329-333`) |
| Engine mutation | `clearApiaryResidueViolation` sets `colony.chemicalResidueViolation = false` (`food-safety.ts:977-997`) |
| Sale gate | `apiarySaleBlocked` (`food-safety.ts:954-969`); called before pricing at `market-channels.ts:897` and `markets.ts:914` |
| Persisted state | `colony.chemicalResidueViolation`, `honeyWithdrawalUntilTick`, lot `lotHoldUntilTick` |
| Observation | Sale refusal codes `HONEY_RESIDUE_VIOLATION` / `HONEY_WITHDRAWAL_ACTIVE` with `enablingTool` |
| Ledger/NAV | No ledger change in the clear tool; sale gate prevents cash |
| Source symbol | `food-safety.ts#clearApiaryResidueViolation`, `#apiarySaleBlocked`, `#honeyResidueViolationActive` |
| Evidence class | source-verified |

## Per-gate trace

- **Exposed / Reachable / Executed:** tool is registered and invocable with
  `colonyId`; `verified` is an optional caller boolean.
- **Effective:** the residue flag survives *unless* the caller passes
  `verified:true` or the colony's `honeyKg <= 0` (`food-safety.ts:989-990`).
  A bare `verified:true` clears it with no persisted re-sample artifact.
- **Observable/recoverable:** the only recovery is disposal or this tool; there
  is no stored sample/verification record to corroborate `verified`.
- **Settled/durable:** flag persists in apiary state; sale block is re-read at
  sale time, so an early bottling cannot escape a later treatment.

## Conclusion

The sale block itself is correct and refuses before quoting. The gap is that
`verified:true` is a caller attestation, not state-derived evidence, so the
"verified re-sample" condition is self-certifiable. See F17-1.
