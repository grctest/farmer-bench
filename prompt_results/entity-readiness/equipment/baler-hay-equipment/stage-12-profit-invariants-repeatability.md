# Stage 12 — Profit, invariants and repeatability

Scope: 365-day reconciliation, second-year persistence, guard paths, invariants/ledger/tick. Chosen persona parameters for any evidence used: fixed seed not executed; ruleset `standard`; canonical opening; horizon 365 days. Runtime dispatcher probes **not authorized**; no runtime success is claimed.

## Verdict

- Overall stage verdict: **Partially functional** (source-verified for wiring; **Not verifiable** for economics/repeatability).
- Technical support: ledger, invariants and tick persistence are wired; several baler mechanics are absent, so a full entity life cycle is not source-complete.
- Economic result: **Not verifiable**. The committed scripted-year reference never buys or operates the baler (`src/farmbench/runner/scripted.ts` references only `sell_forage` at `:1268`), so it is not evidence of baler profitability.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| Cash, inventory, NAV post once per event | source-verified | `postLedgerEntry` balanced check `engine/ledger.ts:132-193`; cash recomputed from ledger in handlers [source-verified] | pass for implemented events |
| Invariants hold every tick | source-verified | `assertStateInvariants` hub `engine/state/invariants.ts` (called from `runTick` `tick.ts:26-43` and snapshot reads) | pass for implemented state |
| Cross-year persistence of lay-up/cold/bale state | source-verified | `layUpYearIndex`, `lastColdExposureYearIndex`, `ForageLotRecord.harvestedYearIndex` (`forage.ts:143`); no year reset of forage lots in `advanceForageNight` (`forage.ts:336-445`) | pass |
| Second-year repeat of baler condition/quality/storage | source-verified partial | persisted seams exist, but quality-to-sale and combustion are incomplete (BALER-003/005) | partial |
| 365-day full-season guard-path run reaches terminal state | not re-probed | no dispatcher probe authorized; source-only | **not verifiable** |
| Published reference profitability proves baler economics | committed-artifact vs source | `docs/reference/scripted-year-baseline.json` / `README.md:3-5` (seed 3 profitable) vs `src/farmbench/runner/scripted.ts` (no baler lifecycle) | **not applicable to this entity** |

## Full trace

- **Public tool/action + exact schema** — full baler surface across stages 1–11: `buy_machine`, `lease_machine`, `configure_machine`, `start_work_order`, `manage_forage schedule`, `activate_work_order`, `refuel`, `schedule_maintenance`, `repair_machine`, `lay_up_machine`, `calibrate_equipment`, `sell_forage`, `sell_machine`, auction tools. Schemas use hand-written (lay-up, scheduler pause) and generated fallback forms (`tools/registry.ts:392-427`; `tools/input-schema-fallbacks.json`) [source-verified].
- **Registration / availability predicate** — `TOOL_REGISTRY` uniqueness at `tools/registry.ts:380-441`; `providerVisibleTools` `:520-522`; `availableToolsForState` `:498-517`; phase gating via `isToolAvailableInPhase` [source-verified].
- **Handler** — `invokeTool` validates, normalizes aliases (`TOOL_ARG_ALIASES`/`normalizeToolArgKeys`, `tools/registry-types.ts`), enforces idempotency (`runner/dispatcher.ts:774-867`) and records transcripts [source-verified].
- **Engine mutation** — all mutations flow through handler → engine helpers → `applyEffects`/`postLedgerEntry` and persisted state seams [source-verified].
- **Scheduler / Night caller** — `runTick` canonical order `tick.ts:26-43`; Night machinery pass `machinery-system.ts:297-314`; shared Night domain pass calls `advanceForageNight` `labor-system.ts:597` [source-verified].
- **Persisted state + invariants** — `assertStateInvariants` hub including machine-id uniqueness `invariants.ts:795`, inventory lot uniqueness `:807`, safe integers `:892-902`, forage validator `invariants-extra.ts:1051-1079` [source-verified].
- **Observation / alert** — `buildObservation` opportunities/deadlines/alerts `observe.ts`; enabling-tool integrity `engine/enabling-tool-integrity.ts#validateRegisteredToolReference` [source-verified].
- **Ledger / NAV settlement** — `postLedgerEntry` balance guard `ledger.ts:157`; scoring buckets include machinery, inventory, receivables `scoring.ts:452-488`; forced-liquidation haircuts `:657-693` [source-verified].
- **Exact source symbols** — `runTick`, `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43,149`); `assertStateInvariants` (`state/invariants.ts`); `postLedgerEntry` (`ledger.ts:132-193`); `scoreFarmRun`, `computeNav`, `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts`); `invokeTool` (`runner/dispatcher.ts:798`).
- **Evidence class** — [source-verified] wiring; [committed-artifact] reference baseline; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | all tools registered once [source-verified] |
| Reachable | Partially | missing combustion/storage capacity/contractor effect |
| Executed | Partially | own-baler loop executes; contractor/completion divergences |
| Effective | Partially | feed/sale loop exists; quality and risk partially dead |
| Observable + recoverable | Pass | status tools/alerts expose state and enabling tools [source-verified] |
| Settled + durable | Partially | ledger balanced; cold-exposure resale basis wrong (BALER-006) |
| Repeatable + economical | Not verifiable | no fixed-seed dual-year run; reference does not cover baler |

## Findings raised here

All findings apply; see `findings-and-fixes.md` for the ranked list and regression scenarios.
