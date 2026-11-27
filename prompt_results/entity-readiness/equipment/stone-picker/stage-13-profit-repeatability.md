# Stage 13 — Profit, invariants and repeatability

**Status: Not verifiable (source-only).** A source-only audit can identify the
unmet mechanics and can show that the catalog rate is unused, but it cannot prove a
365-day fixed-seed season result. No dispatcher probe, no `bun test`, no full check
chain and no live provider were run in this audit.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Purchase / lease / diesel / attach / travel / service / parts / lay-up / resale all have live posting sites | source-verified | stages 2, 6-11 tracing (`applyEffects` `post` legs, `postWorkOrderCosts`, ledger) | pass at source level |
| Bruise / stone-damage reduction is booked into settlement | source-verified | `crop-completion.ts:913-949, 1152-1184` and 1306-1330 (`stones.damage`) | pass |
| Second season persists condition / hours / service / stone memory | source-verified | fields on `MachineState` and `FieldState` (`land-state.ts:75-78`, `field-state.ts:139`), no year-boundary reset for those fields; cold-exposure counter resets only its year index (`machinery-system.ts:1098-1101`) | pass for persisted fields; not runtime-probed |
| Guard paths fail safely | source-verified | stage 12 matrix | pass with listed gaps |
| Fixed-seed 365-day run reaches terminal state without harness faults | — | no run executed | **not verifiable** |
| Stone-picker-specific economic viability | committed-artifact (whole-farm only) | `README.md:3-5` and `CHANGELOG.md` reference result: seed 3 profitable (+431,722¢), seeds 1-2 unprofitable; `scripts/check-reference-year.ts` verifies published flags bidirectionally | **not verifiable** for this machine; whole-farm reference is not a picker ROI |

## Full trace

- **Public tool/action + exact schema.** full season would require: `get_observation`,
  `buy_machine`/`lease_machine`, `configure_machine`, `start_work_order(operation:
  'stone_pick')`, `activate_work_order`, `refuel`, `schedule_maintenance`,
  `repair_machine`, `lay_up_machine`, `sell_machine`/auction tools, `end_phase`,
  `end_day`. Exact schemas are enumerated in stages 1-12.
- **Registration/availability.** `TOOL_REGISTRY` single name set
  (`registry.ts:380-441`), `availableToolsForState` phase/state filter
  (`registry.ts:498-517`), dispatcher horizon guard at `dispatcher.ts:1195-1222`.
- **Handler / engine mutation / scheduler+Night / settlement.** traced in stages 1-12;
  canonical order `clock → climate → events → scheduler → agronomy → … → machinery →
  … → finance → scoring → observation` (`tick.ts:26-43`), four phases/day, 365 days.
- **Persisted state + invariants.** `assertStateInvariants` after every tick
  (`tick.ts:102-104`); ledger cash equality (`invariants.ts:697-700`); unique ids
  (`invariants.ts:789-845`); stone load integer 0..3 (`invariants-foundation.ts:57-61`).
- **Observation/alert.** `buildObservation` per round; opportunity/deadline slices
  (`lat.md/tools.md:21-24`); four-item opportunity cap never rotates to later domains
  (`lat.md/agent-readiness.md:15` — historical context, not verified here).
- **Ledger/NAV settlement.** all money legs post through `postLedgerEntry`/
  `applyEffects`; NAV machinery bucket sums `resaleValueCents` (`scoring.ts:461-462`)
  and stone/soil adjustment at `scoring.ts:287-348`.
- **Exact source symbols.** `engine/facade.ts#createRun`, `#endPhase`, `#stateHash`;
  `engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`; `engine/scoring.ts#scoreFarmRun`;
  `engine/state/invariants.ts#assertStateInvariants`;
  `runner/dispatcher.ts#createSession`, `#invokeTool`;
  `season/orchestration.ts#orchestrateSeason`.
- **Evidence class.** source-verified for code structure; committed-artifact for the
  reference baseline; no runtime-probed evidence and no economic claim for this entity.
