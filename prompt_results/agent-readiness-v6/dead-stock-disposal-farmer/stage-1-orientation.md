# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Are deaths, undisposed stock, severity, deadline clocks and enabling tools visible?

## Trace

| Element | Value |
|---|---|
| Public tools | `get_herd_status` (`foundation.ts:282`), `get_observation`, `get_waste_status`, `manage_predation action=status` |
| Registration | `foundation.ts#foundationToolEntries`; `src/farmbench/tools/registry/predation.ts#predationToolEntries` |
| Handler | `herdStatus` publishes `disposalCompoundingPreview` (`disposalCompoundingPreview` at `livestock-husbandry.ts:1588`); predation status reads herd predation state |
| Engine | `src/farmbench/engine/livestock-husbandry.ts#disposalClock` (line 1446), `#staleDisposalClock` (1548), `#DISPOSAL_COMPOUND_DEADLINE_DAYS` (2, line 1528), `#LATE_DISPOSAL_FINE_CENTS` (15,000, line 1439) |
| Persisted state | death movements with ordinals, disposal duty stamps |
| Observation/alert | `disposal` slice with `deadlineHours`, `daysSinceDeath`, `enablingTool`; compounding preview on herd status |
| Ledger/NAV | read-only |
| Invariant | `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState`, `#assertWasteState` |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass, with the enabling-tool mismatch in stage 6/DS-02b; Settled n/a; Repeatable pass.
