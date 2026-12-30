# Verification method and evidence

## Evidence classes

- **source-verified** — a file/symbol was resolved in the current tree and a
  live caller chain was traced (`rg` over `src/`). Used in every stage document.
- **runtime-probed** — a fixed-seed (`--seed 1`) run through the public
  dispatcher (`invokeTool`) with the output captured under `run/`.

## Runtime probe environment

- Engine: current working tree, `bun`.
- Seed: `'1'` for every run (`createRun({ seed: '1' })`).
- Entry point: `src/farmbench/runner/dispatcher.ts#invokeTool` (the same public
  tool surface an agent uses).
- No LLM provider was invoked; all tool calls are scripted.
- No private forwards and no livestock operations were used.

## Documented preconditions (honesty note)

Full 1,460-phase ticking costs ~1.1 s per tick (~28 min per year), so the
season probe **jumps the clock to the night of each event day** using
`clockAtTick` rather than ticking every phase:

- day 30 Night — `scheduleEngineCoopCapitalCall`
- day 44 Night — `settleDueCoopCapitalCalls`
- day 365 Night — `patronageNight` before tax audit
- day 365 Night (year 1) — `writeDownCoopFailure`

This is sound because the finance Night path is day-keyed and `runTick` passes
`completedClock`; every tested date reaches its real Night systems. The
sibling report `../27-buyer-reputation-farmer/run/probe-season.ts` documents the
same clock-jump pattern.

The probe also injects **one harvested corn lot** (5,000 bu, 14% moisture) on
day 360 so the co-op delivery surface can be exercised without replaying the
full crop-agronomy cycle. That is a documented precondition; it does not touch
the co-op code paths under test.

## Probe files and captured outputs

| File | What it proves |
|---|---|
| `run/probe-coop-season.ts` / `.output.txt` | join → capital call → delivery → day-365 patronage split → NAV haircut → failure write-down |
| `run/probe-coop-call-tools.ts` / `.output.txt` | schedule / duplicate-refusal / defer / pay tool path and ignored caller terms |
| `run/probe-coop-gating.ts` / `.output.txt` | post-failure and post-departure delivery and patronage (F1/F2) |

## Commands used

```sh
cd /workspace/farmer-bench
bun prompt_results/agent-sales-readiness-v2/37-coop-patronage-farmer/run/probe-coop-season.ts
bun prompt_results/agent-sales-readiness-v2/37-coop-patronage-farmer/run/probe-coop-call-tools.ts
bun prompt_results/agent-sales-readiness-v2/37-coop-patronage-farmer/run/probe-coop-gating.ts
bun scripts/check-helper-callers.ts
bun scripts/caller-presence.ts
```

A validation-enabled run (`endPhase(..., { validate: true })` through the
patronage path) also passed `assertStateInvariants`, including the
`coop_equity` ledger == persisted-equity invariant
(`src/farmbench/engine/state/invariants.ts:318`).

## Limits

- Only the co-op patronage lens was probed; general farm profitability and
  non-co-op sales were not.
- The probe does not exercise the full default→failure escalation
  (`settleOverdueCoopCalls` → `scheduleEngineCoopFailure`), which was checked by
  source chain only (Stages 5–6).
