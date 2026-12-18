# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that
producers precede consumers, or is the ordering cosmetic?

**Verdict: the ordering is live and settlement-bearing, but there is no
committed artifact that demonstrates producer-before-consumer. All observable
"ordering" evidence is hash equality, which both orderings satisfy.**

## Design intent (lat.md, non-test docs)

- `lat.md/simulation.md#Tick ordering` — `runTick` validates the system set and
  order (simulation.md:19–23).
- `lat.md/architecture.md#Run lifecycle` — every agent phase ends in
  `endPhase` → `runTick` → snapshot; the year is 365 days × 4 phases = 1,460
  ticks (architecture.md:17–29, `core/calendar.ts`).
- `lat.md/scheduler.md#Scheduling loop` — the scheduler posts fuel/wear and
  gates completion (scheduler.md:57–63).
- `lat.md/design-decisions.md#Evidence over claims` — publication requires
  collected artifacts; a claim that cannot be executed is not evidence
  (design-decisions.md:57–63).

## Source-verified trace

1. The season path really executes the ordering: tool `end_phase`/`end_day` →
   `runner/phase-advance.ts#advanceSessionPhase` (116) →
   `facade.ts#endPhase` (340) → `tick.ts#runTick` (102–104) on every one of the
   1,460 ticks. The ordering is therefore not dead code.
2. Settlement consequence is real: `scheduler/index.ts#createSchedulerSystem`
   calls `runScheduler` (2528), records completed work orders (2538–2541) and
   posts fuel and wear via `workOrderFuelBurnL` / `weatherWearMultiplier`
   (2553–2570). Trafficability affects whether these postings happen at all
   (971, 1811).
3. Observation consequence: `observe.ts#buildObservation` publishes the flag
   and stamps `trafficableSourceTick: clock.ticks` (4439–4440) at read time —
   a misleading freshness claim (F2).
4. Committed artifacts reviewed (read, not executed):
   - `tests/golden/canary-hashes.ts` — 24-tick no-op canary hash chain; pins
     "what the current order hashes to", not why the order is correct.
   - `tests/unit/consequence-single-mode-determinism.test.ts` — same-seed
     hash-chain equality only.
   - `docs/reference/scripted-year-baseline.json` — per-seed `openingNavCents`,
     `terminalNavCents`, `profitCents`, `harvestedCropLots`, `finalHash`; no
     ordering / trafficability visibility field.
   None asserts that a producer write is consumed in the same tick.

## What works

- A `--seed 1` year is deterministic and produces observable NAV, hash and
  work-order evidence; the inverted order is faithfully present in all of it.
- The lag manifests in state and observation, so a careful agent can detect it
  by comparing `trafficabilityReason` to `trafficable` across two ticks.

## What is broken / missing for an agent

- **F6 (Low):** no ordering-specific regression vector or reference-year field
  exists; the benchmark cannot tell "correct producer-first order" from
  "correct inverted order".
- **F2 (Medium):** the only freshness evidence published to the agent is
  mislabelled, so the agent is actively told the stale value is fresh.
- The guarantee the lens asks about is therefore observable only as a
  deterministic one-tick lag, with no artifact asserting it should be absent.

## Fix

See [F2 and F6 in findings-and-fixes.md](findings-and-fixes.md): persist and
publish the true write tick, add a same-tick visibility regression test, and
(per F1) either reorder the canonical tuple or adopt a read-time authority. A
reorder must be paired with a golden-canary update and a comparability note in
`CHANGELOG.md`, since it changes run hashes by design.
