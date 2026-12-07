# Farm owner (`W-owner`, role `owner`) — entity readiness audit

- **Entity:** the farm owner as an operational worker/supervisor, id `W-owner`, role string `owner`.
- **Evidence setup:** seed 42, current ruleset, opening scenario `standard` (canonical), horizon 365 days.
- **Overall verdict:** **Partially functional**.
- **Technical support:** owner hours, the 12 h/day cap, the overtime band, fatigue slip, the
  certification exemption and span-of-control are implemented and reachable through real paths,
  but the owner is **not** a `WorkerState`: availability/fatigue live in the separate
  `extendedSystems.wellbeing` seam, and several prompt-named symbols do not exist in current source.
- **Economic result:** the owner's labour is correctly **unpriced** (`0` ledger cents), so an
  owner-only farm cannot be made to "pay itself"; the 1.5× owner overtime band is defined but
  economically inert because owner pay is always zero. Owner-only profitability is not asserted
  from one seed.

## Files

| File | Covers |
|---|---|
| `stage-01-04-identity-assignment-skills-scheduling.md` | stages 1–4: identity/role, best/worst assignment, certs/training exemption, scheduling/capacity/fatigue/12 h cap |
| `stage-05-08-authority-payroll-safety-performance.md` | stages 5–8: supervision/span, payroll/unpriced labour, worker safety/illness, performance/autonomy |
| `stage-09-12-duties-capacity-observation-economics.md` | stages 9–12: duties/system interaction, gate rejection, observation/recovery, economics/invariants/repeatability |
| `findings-and-fixes.md` | ranked findings OWN-01.. with exact fixes and regression scenarios |
| `verification.md` | what was verified, what was not, rg patterns, evidence-class summary |

## Verdict summary

| Aspect | Result |
|---|---|
| Owner identity / root of org chart | Pass (source-verified) |
| Owner hours / 12 h cap / overtime band | Pass at activation, with a coarse 2 h-per-order projection (OWN-04) |
| Owner unpriced labour / no owner wage | Pass (source-verified) |
| Owner certification exemption | Pass (real branch) |
| Owner fatigue → availability | Partial: modelled in wellbeing, not `WorkerState`/`workerAvailable` (OWN-01) |
| Prompt-cited symbols (`ownerCapacityMultiplier`, `WorkerWorkOutcome`, `updateWorkerDay` owner fatigue) | Drift (OWN-02) |
| Off-farm income / owner income posting | Not verified in this pass (OWN-05) |
| Runtime 365-day owner-only run | **Not re-probed** |
