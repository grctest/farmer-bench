# Stage 05 — Enabling tools and phase gates — power export meter

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `NO_POWER_EXPORT` names `settle_energy_contracts` | `engine/power-system.ts:522-531` |
| source-verified: settlement tools phase `M/A/E`, status `*` | `tools/registry/diversification.ts:248,312`; `operations.ts:999` |
| source-verified: enabling tool published in `energySiteStatus` | `diversification.ts:558-562` |
| source-verified: `availableToolsForState` filters by phase/domain | `tools/registry.ts#availableToolsForState` |

## Full implementation trace

**Public tool/action.** `settle_energy_contracts` creates the meter balance; `sell_power_export`/`settle_power_export` consume it; `get_power_status` and `get_enterprise_status` disclose state.

**Registration/availability.** Status is always available; settlement opens only in `M/A/E`. With no meter, the engine returns `NO_POWER_EXPORT` and names `settle_energy_contracts`, giving an actionable path rather than a silent empty sale.

**Handler → engine mutation.** No hidden state: the meter is read from `extendedSystems.power`, and no caller can forge a balance. Lien and grid guards precede mutation.

**Scheduler/Night.** Phase locks are enforced by `availableToolsForState`; no off-phase settlement path found.

**Persisted state/invariants.** Sequence and stamps persist across ticks.

**Observation/alert.** Enabling tool is in rejection data and status. The two settlement names are the F-PE-03 exposure nuance, not a reachability blocker.

**Ledger/NAV/settlement.** No cash posts before the enabling tool has run.

## Conclusion

The enabling path is published and phase-gated with specific non-destructive codes. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
