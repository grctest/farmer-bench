# Stage 8 — Interaction with the enterprise it serves (robotic milker, rerun3)

Verified current: a control Night with no asset/power/dairy herd leaves state unchanged; with a dairy herd, the persisted stamp (`missedMilkings:0`, `lastMilkDay`) is consumed by `advanceHerdForTick`; an unpowered milker leaves the herd silently unserved only in the sense that no stamp is applied (a power notice is emitted). Verdict: mostly functional (RM-02).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| No-asset/no-power unchanged | `automation.ts` advisory/power branches | source-verified | pass |
| Persisted stamp consumed | `autoMilking` → `advanceHerdForTick` | source-verified | pass |
| Failed/unpowered not silent | `power_unavailable`/`no_execution_seam` notices | source-verified | pass |
| Milk still requires collect | `dairy-operations.ts#milkAndBlock` | source-verified | RM-02 |

## Full trace

- **Tool/action:** Night execution; downstream herd/tank reads.
- **Handler:** stamp on dairy herds only; collect still enforces parlor/robot, withdrawal, SCC, tank temperature, residue.
- **Observation:** delivery/stamp notice with enabling tool.

## Findings / now-fixed

- RM-02 carried here. No silent milk mint; no farm-wide stamp (species-scoped).
