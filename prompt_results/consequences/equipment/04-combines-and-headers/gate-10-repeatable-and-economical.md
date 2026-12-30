# Gate 10 — Repeatable and economical

**Verdict: Partially functional (source-verified); not runtime-probed.** The harness has
deterministic seeds and year-boundary-safe state, and guards fail closed with explicit
codes. Repeatability/economics of a second full season cannot be confirmed without a
fixed-seed dispatcher probe.

## Required proof

| Field | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | Same tool set; `advance_one_day`/`end_day` for year rollover; `get_machinery_status`; `get_nav_breakdown`. |
| Handler | All handlers are pure `(state,args,context) → result` and return full state; the dispatcher validates schema and idempotency (`invokeTool`). |
| Engine mutation | State is canonicalised and hashed (`core/canonical.ts`); all seeded draws use dedicated RNG coordinates (`seed`, `clock.day`, phase, machine id); no wall-clock or random sources. |
| Scheduler / Night caller | `createSchedulerSystem` + `createMachinerySystem` are deterministic tick systems with fixed ordering; `autoResumeDecision` applies the 21-day cap across years. |
| Persisted state | All machine/lot/ledger state is in `FarmState`; year boundary only changes calendar stamps (`dayOrdinal`), never resets machinery condition/settings/debt. |
| Observation / alert | Stable notice/alert ids per year/day/order; `get_machinery_status` is deterministic; `enablingTool` references are validated. |
| Recovery action | Every recovery is idempotent or fails safely: `calibrate_equipment` blocks on laid-up/frozen; `repair_machine` returns `REPAIR_ALREADY_PENDING` while down; `unload_grain` refuses `GRAIN_TANK_EMPTY`/`TANK_CAPACITY`; `lay_up_machine` refuses `ALREADY_LAID_UP`; `configure_machine` re-configures idempotently (switch hours only when changed). |
| Buyer / disposal gate | Refusal codes are explicit (`IMPLEMENT_INCOMPATIBLE`, `COMBINE_SETTINGS_OUT_OF_BOUNDS`, `GRAIN_TANK_FULL`, `MACHINE_OUT_OF_SERVICE`, `DUE_SERVICE`, `NEEDS_INPUT_DELIVERY`); no silent fallback. |
| Ledger / NAV settlement | Balanced postings; no double-post paths; `bankruptcyReason` fails closed; `isRankable` requires `completed`/`bankrupt`; `scoreFarmRun` reports both bases. |
| Exact source symbol(s) | `src/farmbench/runner/dispatcher.ts#invokeTool`; `src/farmbench/core/canonical.ts#canonicalHash`; `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#bankruptcyReason`; `src/farmbench/runner/rankability.ts#isRankable`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`. |
| Evidence class | `source-verified`; see `verification.md` for the explicit non-re-probed statement. |

## Second-season termination

- `AUTO_CANCEL_PAUSED_DAYS = 21` and `MACHINE_HOLD_DAYS = 5` bound stale pauses; an
  unharvested mature stand carries a no-yield history row into the next year rather than
  crashing the harness (`scheduler/carry-over.ts#carryOverFieldMarkers`).
- `repossessExpiredLeases` removes expired leases; `completeReadyRepairs` clears downtime;
  no code resets condition/settings/combine-debt on the year boundary.
- **Not verified:** a real second season run (horizon 365 then 730 and `realism_v1` for
  zoned harvest) was not executed; the prompt prohibits runtime probes without explicit
  authorization.
