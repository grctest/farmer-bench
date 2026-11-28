# Stage 5 — Bin entry — worker-safety and PPE farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `bin_entry` | lotId, oxygen/harness/observer args | operations registry | `performBinEntry` (`bin-entry.ts:160`) validates lot and gates | incident/loss effects persist | denied-entry incident records | source-verified |
| `manage_storage action=enter_bin` | same fields | storage registry:549 | same `performBinEntry` authority | same effects | same result codes | source-verified |

## Complete trace

Both public handlers share `performBinEntry`, so oxygen defaults, crust/harness/observer gates, lot validation, dust/fire loss, owner exposure and unique entry ids are identical across paths. `assertBinEntryState` protects invariants. No parity finding.
