# Stage 3 — Spot checks

On payment day, check filed acres against planted evidence within tolerance.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | Internal to `postFsaArcPlc` (Night, Day 215) and previewed by `fsaPaymentReadout`. |
| Reachable | Runs only when an ARC/PLC election and a filed report exist. |
| Executed | `acreageSpotCheck` (programs.ts:1675) with `fsaPlantedAcresForCrop` (programs.ts:1134). |
| Effective | Tolerance default `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` (programs.ts:899); variance uses planted acres as the denominator (line 1701). Over-filing -> `FILED_EXCEEDS_PLANTED`, under-filing -> `PLANTED_ACRES_MISMATCH`; zero planted -> `PLANTED_ACRES_MISMATCH` (lines 1688-1698). |
| Observable/recoverable | Settlement posts `NOTICE-FSA-SPOTCHECK-...` with the code and evidence source (programs.ts:1543-1557); the readout returns the preview. |
| Settled/durable | Withheld payment persists as no cash posting; the notice is idempotent by crop/year id. |
| Repeatable/economical | Re-filing changes the next check. |

## Per-stage trace

- **Tool/schema:** none direct; preview through `get_fsa_payment`.
- **Handler:** `src/farmbench/engine/programs.ts#acreageSpotCheck`,
  `#fsaPlantedAcresForCrop`, `src/farmbench/engine/fsa.ts#fsaPaymentReadout`.
- **Engine mutation:** cash/receivable only when the check passes.
- **Scheduler/Night caller:** `postFsaArcPlc` (programs.ts:1484), called from Night.
- **Persisted state/invariants:** applications + notices.
- **Observation/alert:** spot-check notice; readout `verification`.
- **Ledger/NAV:** payment posting (Stage 6).
- **Source symbol:** `src/farmbench/engine/programs.ts#acreageSpotCheck`,
  `#fsaPlantedAcresForCrop`, `#FSA_ACREAGE_SPOT_TOLERANCE_PCT`.
- **Evidence class:** source-verified.

## Notes

- Preview and settlement both call `acreageSpotCheck` on the same evidence, so
  they agree (the preview hardcodes `tolerancePct: 5` instead of the constant —
  finding A-04).
- `fsaPlantedAcresForCrop` prefers standing crop, then current-year field
  history, then FSA base acres (programs.ts:1159-1164). Because base acres are a
  non-zero fallback, a filed report passes even when nothing was planted, as long
  as base acres exist (finding A-06). Harvested acres are handled: after harvest
  the history record provides the evidence.
- Leased acres: fields carry their acres in `state.fields`, so leased ground is
  represented through field history like owned ground.
