# Prompt: The observability-fidelity farmer

Audit of `prompts/extra-prompts/information/10-observability-fidelity-farmer.md`
against the current `src/` and `lat.md/` tree (re-derived 2026-12-29). The lens
is narrow: fidelity levels should edit only the agent's prompt view and never
canonical state or tool payloads, and they must remain observable and correct
through the public tool surface and a 365-day season.

## Implementation verdict (2026-12-30)

**All recorded findings are implemented and verified.** The H3 contract was
resolved explicitly as a **fidelity-scoped tool surface**: read tools keep the
session-level projection (so a fidelity level cannot be bypassed through
`get_observation`), but no tool payload publishes an `observability` metadata
block or `reportKey`. Cross-tool noisy values now agree with the observation
because both projections share one metric-aware, entity-scoped draw per
field/herd and clamp health to `0..100`. `missing` no longer leaves dangling
field/herd references in dependent views or alerts. The observability
neutrality check executes a real fixture instead of trusting caller booleans.
The fidelity label persists across JSON reloads while canonical state hashes
stay identical across levels. The four-level taxonomy is now authoritative in
the catalog, run-config invariant, scenario library and docs, and the
published per-level knobs drive the transform.

The original audit text below is kept intact as the historical finding record;
see the "Implementation status" section in
[findings-and-fixes.md](findings-and-fixes.md) for per-finding file/test
evidence and intentional behavior changes. Full 365-day live runs remain
unexecuted in this environment (same cost limitation as the audit); short-
horizon parity, state hashes and the committed reference year cover that gap.

## Verdict

**Qualified pass on the core guarantee; FAIL on the stricter prompt-view-only contract and on fidelity correctness.**

- **Canonical state and settlement are fidelity-invariant (PASS).**
  At seed `1`, identical actions at `full`, `noisy`, `delayed` and `missing`
  produce the same `stateHash` (`1ce4cfbf...` after a one-day round trip),
  same `finalHash`/NAV/cash on the one-day lifecycle driver
  (`23f7d9e4...`, `navCents 22,053,421`, `cashCents 9,859,347`), and write-tool
  payload hashes are identical.
- **Fidelity is not prompt-view-only (FAIL — H3).** `invokeTool` projects every
  read-only tool payload through `applyAgentObservability`/`applyObservability`,
  so read-tool payloads differ by level and every non-full payload carries an
  `observability` metadata block (`level`, `reportKey`, notes).
- **Fidelity is not internally consistent (FAIL — H1, H2).** Noisy read-tool
  payloads scale absolute-offset fields as percentages (health 100 → −199.74…
  399.74; soil temperature 20 °C → 0.02…39.98 °C) and disagree with the
  observation surface for the same field/herd; at `missing`, omitted fields and
  herds remain referenced by dependent views and alerts.
- **Observability correctness checks are self-attested (FAIL — M1).** The
  `observability-state-neutrality` exploit check reads two caller booleans that
  default to `false`, so it always passes without running the transform.
- **Year-scale evidence is source-verified, not re-run.** A full 365-day
  dispatcher year costs ~10 s+/day in this environment; the report uses
  shorter fixed-seed probes plus the committed seed-1 reference artifact
  (`docs/reference/scripted-year-baseline.json`).

## Evidence summary

| Check | Result | Evidence |
|---|---|---|
| `applyObservability` leaves canonical state untouched | PASS | `probes/probe-01-baseline-and-prompt.seed1.out` |
| `buildObservation` has no fidelity parameter | PASS | `src/farmbench/engine/observe.ts#buildObservation` |
| Write-tool payload parity across levels | PASS | `probes/probe-03-round-trip.seed1.out` |
| Read-tool payload parity across levels | FAIL (H3) | `probes/probe-02-tool-payloads.seed1.out` |
| Noise magnitude correctness | FAIL (H1) | `probes/probe-06-noise-magnitudes.seed1.out` |
| Missing-level dependent views/alerts consistent | FAIL (H2) | `probes/probe-05-alerts-and-dependent-views.seed1.out` |
| Alerts carry fidelity values / hidden truth | PASS with caveat (H2) | `probes/probe-05-alerts-and-dependent-views.seed1.out` |
| One-day round trip state/nav parity | PASS | `probes/probe-03-round-trip.seed1.out` |
| One-day settlement parity | PASS | `probes/probe-04-settlement.seed1.out` |
| Fidelity survives state persistence/reload | FAIL (M2) | `probes/probe-07-fidelity-persistence.seed1.out` |
| Observability neutrality check is real | FAIL (M1) | `src/farmbench/validity/exploits.ts#observabilityNeutralityCheck` |

## Report contents

- [verification.md](verification.md) — evidence classes, environment limits, probes, anchors
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [01-canonical-baseline.md](01-canonical-baseline.md)
- [02-prompt-view.md](02-prompt-view.md)
- [03-observation-build.md](03-observation-build.md)
- [04-tool-payloads.md](04-tool-payloads.md)
- [05-alerts.md](05-alerts.md)
- [06-round-trip.md](06-round-trip.md)
- [07-settlement.md](07-settlement.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)

## Method

- Evidence classes: `runtime-probed (seed 1)` (or the named probe seed) for
  every probe output checked into `probes/`; `source-verified` for live-caller
  traces; `committed reference (seed 1)` for
  `docs/reference/scripted-year-baseline.json`.
- Fixed seed `--seed 1` for all default probes; `probe-seed-3` is used once in
  probe-05 solely to force the 20% `missing` draw to omit `F-001` and `H-001`.
- No live model provider was invoked. `runProviderDay` was source-traced only.
- No `src/`, test, catalog, config or `lat.md/` file was modified.
