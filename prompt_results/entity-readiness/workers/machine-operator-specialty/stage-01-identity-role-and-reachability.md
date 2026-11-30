# Stage 1: Identity, role and reachability — Machine operator specialty

**Stage verdict: Functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Specialty identity | `workforce.ts:29-34` `machine_operator` label 'Field and harvest machinery', `minSkill=0.6`. | source-verified | pass |
| Exposed — manage_workforce | `src/farmbench/tools/registry/workforce.ts:33-90,213-218` one `manage_workforce` entry (domain `labor`, phase M/A/E) delegates to `setWorkerSpecialty` and `attemptCertification`. | source-verified | pass |
| No alias collapse | `scheduler/index.ts:238-255` machine ops map to `machine_operator`; `spray` to `spray_hand`; contractor is `machineId='CONTRACTOR'` (`coop-system.ts:619-620`), not a specialty alias. | source-verified | pass |
| Reachability | `labour-management.ts#hireWorker/#hireMarketCandidate` + `setWorkerSpecialty` assign from opening state. | source-verified | pass |
| Fixed-seed 365-day dispatcher success | No operator authorization; not re-probed. Committed reference artifacts are dated evidence only. | source-only | not verifiable |

## Complete trace

- **Exposed** — Tool/action and exported schema are registered once in the correct phase/domain and provider-visible.
- **Reachable** — The correct agent reaches the action from the opening state with no forged values or hidden prerequisite.
- **Executed** — Dispatcher validation/normalization routes to the real handler and the engine/scheduler/Night pass runs.
- **Effective** — The persisted production, quality, risk or economic variable changes from engine-derived truth.
- **Observable / recoverable** — Observations, notices and specific rejection codes disclose state, prerequisites and the next enabling tool.
- **Settled / durable** — Ledger/NAV post once and invariants/snapshots survive the next tick, phase and year boundary.
- **Repeatable / economical** — A second cycle works and guard paths fail safely; entity profitability is not inferred from the reference run.

## Gap / agent consequence

The role is a distinct specialty and reachable without forged qualifications.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `COLD_START_REFUSED`, `FUEL_EMPTY`, `MACHINE_LAID_UP`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
