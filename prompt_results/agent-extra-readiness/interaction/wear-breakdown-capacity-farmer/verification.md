# Verification

Re-derived against the current `src/` and `lat.md/` tree on 2026-12-29 for the
`interaction/11-wear-breakdown-capacity-farmer` prompt.

## Evidence classes

- `source-verified` — file, symbol, exports and live-caller occurrences checked
  in `src/`.
- `runtime-probed` — fixed-seed (`--seed 1`) public-dispatcher probe run with
  `createRun({seed:'1'})` → `createSession` → `invokeTool`.
- `reference-artifact` — committed `docs/reference/scripted-year-baseline.json`.

No live model provider was invoked.

## Limitation (year scale)

A full 365-day live dispatcher year is impractical here (≈8–15 s per simulated
day → 1–1.5 h per year; the task note confirmed ~10 s+ per day). Year-scale
evidence is therefore taken from:

- the committed seed-1 / seed-3 reference artifacts
  (`docs/reference/scripted-year-baseline.json`), and
- fixed-seed day-scale probes (`probes/`).

This does **not** replace a full 365-day replay; findings about year-long
behaviour (notably F1) are derived from the deterministic state stamp and the
day-scale probe, not a completed 365-day run.

## Prompt anchor resolution

| Anchor | File | Symbol | Exported | Live caller |
|---|---|---|---|---|
| `engine/machinery.ts#applyMachineWear` | yes | yes | yes | `machinery-system.ts` L549/570; `inputs.ts` L998; `registry-livestock.ts` L1855 |
| `.../machinery.ts#rollBreakdown` | yes | yes | yes | `machinery-system.ts` L502; `registry-livestock.ts` L1862 |
| `.../machinery.ts#machineGrounded` | yes | yes | yes | `capacity.ts` L437; `machine-capability.ts` L207; etc. |
| `.../machinery.ts#repairQuoteCents` | yes | yes | yes | `machinery.ts` L1123; `machinery-repair.ts` L337; `shop.ts` L354 |
| `.../machinery.ts#repairPartsDelayDays` | yes | yes | yes | `repairDowntimeDays` L1083 |
| `.../machinery-system.ts#MACHINE_LAY_UP_NOTICE` | yes | yes | yes | `machinery-system.ts` L2695; `machinery-logistics.ts` L1708 |
| `.../scheduler/capacity.ts#capacityResourcesForState` | yes | yes | yes | `scheduler.ts` L201; `dispatcher.ts` L441; many |
| `.../observe.ts#buildObservation` | yes | yes | yes | `observe-views.ts`, `observe.ts` L1079 |

Doc anchors resolved: `lat.md/machinery-labor.md#Machinery wear`,
`lat.md/scheduler.md#Capacity`, `lat.md/machinery-labor.md#Acquisition and
auctions`, `lat.md/finance.md#Ledger`.

## Probe index

| Probe | Runtime | Output |
|---|---|---|
| `probes/probe-01-orientation-acquisition.seed1.ts` | yes | `…seed1.out` |
| `probes/probe-02-wear-breakdown.seed1.ts` | yes | `…seed1.out` |
| `probes/probe-03-layup.seed1.ts` | yes | `…seed1.out` |
| `probes/probe-04-repair-delay.seed1.ts` | yes | `…seed1.out` |
| `probes/probe-05-reference-artifacts.seed1.ts` | yes | `…seed1.out` |

Probe determinism notes:

- Probe-02/04 mutate state (`condition`, `readyTick`) to reach a scenario in one
  phase; the mutations are stated in the probe headers and each reading comes
  from a public tool call. Without injection, a breakdown happened naturally on
  seed 1 tick 0, so the breakdown path is genuinely observed.
- Probe-03/04 depend on the day-1 Night pass; repeated runs produced identical
  layout.

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| F1 | critical | auto day-1 lay-up zeroes machine capacity for the rest of the year |
| F2 | high | breakdown auto-repair is free and emits no notice |
| F3 | high | four machine lenses are one collapsed counterfactual |
| F4 | medium | lay-up uses calendar-only freeze while wear uses temperature |
| F5 | medium | slot loss cause not broken out; asset watch names `repair_machine` for laid-up |
| F6 | medium | repair spend not published by machinery tools/observation |
| F7 | low | `repair_machine` returns two quotes ~25× apart |
| F8 | low | breakdown resume is deferred one tick; resume list empty |
| F9 | low | doc-named `recordMachineDistanceKm` has no live caller |

Coverage: 9 findings; all have a file/symbol live-caller chain and/or a
`--seed 1` probe.

---

## Post-implementation verification (2026-12-31)

Re-run from the repository root against the implemented fixes. Original audit
evidence above is preserved; this section records fresh commands and results.

| Command | Result |
|---|---|
| `bun prompt_results/agent-extra-readiness/interaction/wear-breakdown-capacity-farmer/probes/probe-03-layup.seed1.ts` | PASS — day-1 Night now `laidUpCount: 0`, `capacity.machines: 10`, `frozenByTemperature: false`; no calendar-only lay-up. |
| `bun prompt_results/agent-extra-readiness/interaction/wear-breakdown-capacity-farmer/probes/probe-02-wear-breakdown.seed1.ts` | PASS — breakdown emits `MACHINE_BREAKDOWN`, persists `repairResumeWorkOrderIds: ["WO-001"]`; completion charges `155455`c to repairs, emits `REPAIR_COMPLETED`, order returns to `active` on the same pass. |
| `bun prompt_results/agent-extra-readiness/interaction/wear-breakdown-capacity-farmer/probes/probe-04-repair-delay.seed1.ts` | PASS — `chargedQuoteCents: 155455` equals `repairQuote.totalCents` and the ledger debit; slot withheld for 2 days and returned; `auditFullConditionQuoteCents` now the only full-condition audit label (probe reader updated). |
| `bun test tests/unit/engine/wear-breakdown-capacity-readiness.test.ts` | PASS — 5 tests, 26 expects: breakdown charge/notice/resume + replay idempotency; capacity per-cause counts + laid-up asset watch; repair quote label; winter lay-up rollover; four distinct machinery lenses. |
| `bun test tests/unit/engine/p0-machinery-integrity.test.ts tests/unit/runner/cold-start-lens.test.ts` | PASS — 10 tests (updated audit-quote field name; existing spring/winter lay-up and cold-soak lens). |
| `bun test tests/unit/engine/enh-slice-13b.test.ts tests/unit/engine/flood-machinery-emergency.test.ts` | PASS — 26 tests. |
| `bunx biome check --diagnostic-level=error <all touched files>` | PASS — no errors in the touched files. |
| `lat check` | Executed after the `lat.md/machinery-labor.md` update; exit code 0 with 279 pre-existing repository-wide errors (unrelated missing sections/long paragraphs). No new diagnostics were introduced by the changed line. |

### Stale reference artifacts (not regenerated here)

The four machinery counterfactual lens transforms changed from a single static
SOUND/WORN patch (and an identity lay-up transform) to distinct real seams
(F3). Therefore the committed lens entries in
`docs/reference/scripted-year-baseline.json` for
`cold-start-machinery-farmer`, `equipment-winter-lay-up-farmer`,
`flood-machinery-emergency-farmer` and `50-machine-age-condition-farmer`
(`carefulHash`, `controlHash`, `deltaCents`) are stale. Per the task guardrails
no golden/reference regeneration was run (`bun run golden:update` /
`bun run reference:year` are prohibited here). Comparability impact: the
reference baseline still validates the old collapsed counterfactual; a
`reference:year` regeneration is required before comparing year-scale lens
numbers against the fixed engine.

### Unrelated pre-existing failure observed during a broader pair run

`bun test tests/unit/engine/machinery-09-gaps.test.ts tests/unit/engine/machinery-configuration-uptime.test.ts`
resulted in 40 pass / 1 fail: the "run-dry idles diesel work until delivery" test
expects `refuel` to return `OK` but receives `FUEL_DELIVERY_SCHEDULED`. That
refuel scheduling path is outside this report's touched files and was not
modified here (likely concurrent work in the shared tree); it is recorded for
honesty and not counted as part of this lens.
