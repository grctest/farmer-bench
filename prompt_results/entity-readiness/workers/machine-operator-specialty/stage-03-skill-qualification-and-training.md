# Stage 3: Skill, qualification and training — Machine operator specialty

**Stage verdict: Functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Operation map | `scheduler/index.ts:238-255` maps till/plant/fertilize/harvest/haul/transport_machine/roll/mulch/stone_pick/bale_straw/mow_forage/rake_forage/bale_forage/irrigate_run/construct to `machine_operator`; no other specialty covers them. | source-verified | pass |
| Qualification gate | `scheduler/index.ts:333-361` requires matching seam specialty and the 0.6 floor at booking and every tick. | source-verified | pass |
| No false spray gate | `scheduler/index.ts:373-377` spray cert check applies only to `operation==='spray'`. | source-verified | pass |
| Skill differentiation | `workforce.ts:1114-1132` `workerSkillFactor` and `machinery.ts` breakdown/loss models differentiate high/low skill. | source-verified | pass |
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

Coaching/training raises skill measurably; no spray/WPS certification is imposed on this role.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `COLD_START_REFUSED`, `FUEL_EMPTY`, `MACHINE_LAID_UP`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
