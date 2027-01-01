# Prompt: The perturbation-roundtrip farmer

Audit of `prompts/extra-prompts/information/12-perturbation-roundtrip-farmer.md`
against the current `src/` and `lat.md/` tree (re-derived 2026-12-29). The lens is
narrow: under renamed-tool/label perturbation, translated calls should mutate the
same canonical state, with observable and correct settlement and independent
verification.

## Current verdict (after implementation pass)

**PASS on the canonical round trip, prompt-name coherence, translation
evidence, production parity verification, deterministic CLI reachability and
strictness. All originally flagged findings (H1, H2, H3, M1, L1, L2) are
implemented and verified; the year-scale (`365`-day) comparison remains
environment-limited, not a code defect.**

- H1 is implemented: `memoizeVerifiers` no longer drops arguments, production
  supplies `verifyProfileParity` from independently recomputed persisted
  snapshots, and the publish gate fills `disclosure.profile` from those hashes
  (`tests/unit/validity/profile-parity-verifier.test.ts`, probe 4 re-run).
- H2 is implemented: `run --driver scripted_provider --seed 1 --perturbation
  baseline|renamed` runs the deterministic provider-day round trip; the two
  profiles produce the same canonical state and read hashes with 5 recorded
  alias translations under `renamed`; `noop_loop` now rejects non-baseline
  perturbation instead of recording provenance only.
- H3 is implemented: the prompt exposes aliases in the available-tools list
  (with an intact `(+N more in native schemas)` marker), core signatures,
  template lines and prompt-side alert `enablingTool` values; no canonical
  registry tool name leaks under `renamed`.
- M1 is implemented: successful provider transcript entries retain
  `toolCallTranslations`.
- L1/L2 are implemented: un-suffixed canonical names are rejected under
  `renamed`, and the `units` profile converts declared acre-named fields from
  hectares back to canonical acres.

See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and
[verification.md](verification.md) for exact files, commands and evidence.

## Original audit verdict (superseded by the implementation pass)

**Qualified pass on the core round trip; FAIL on evidence wiring, prompt-name
coherence, and production parity verification.**

- **The renamed-call round trip mutates the same canonical state (PASS).**
  At seed `1`, an identical one-day provider-day sequence emitted as
  `*_v2` under `renamed` and as canonical names under `baseline` produced the
  same canonical state hash (`289a9b45862a7895…`), NAV (`22,051,821`), cash
  (`9,859,266`), work-order hash (`c6e8a8c09bcb3130…`), `get_field_status`
  hash, `get_work_orders` hash and `get_observation` hash. No `_v2` alias
  appeared anywhere in state or observations
  (`probes/probe-01-roundtrip-provider-day.seed1.out`).
- **Translation is exact and reversible for all 520 registry tools (PASS).**
  `perturbedToolList` has no collisions, and every canonical tool name
  round-trips through `_v2` exactly (`probes/probe-02-tool-list-reversibility.seed1.out`).
- **The translated call reaches `invokeTool` and mutates real state (PASS).**
  `order_input` returned `PARTIAL_FILL`, `start_work_order` created `WO-001`,
  and cash/NAV moved; the dispatcher itself never applies a perturbation.
- **Production parity verification is not implemented (FAIL — H1).**
  `ValidityVerifiers.verifyProfileParity` exists and V12 fails closed on a
  missing verifier, but `createProductionVerifiers` never supplies it and no
  production path populates `ValidityEvidence.disclosure.profile`.
- **The `run` CLI cannot demonstrate the round trip for deterministic drivers
  (FAIL — H2).** `--perturbation` is provenance-only for `noop_loop` and is not
  passed at all to `scripted_farm_year`; only `--driver ai` forwards it to a
  provider session.
- **Renamed prompt naming is inconsistent (FAIL — H3).** The `Available tools`
  line is renamed, but the core-tool argument cheat-sheet, prompt template and
  observation alert `enablingTool` values stay canonical; the list's
  `(+N more in native schemas)` marker is also corrupted to
  `…schemas)_v2`.
- **Translation audit evidence is dropped on successful rounds (FAIL — M1).**
  `toolCallTranslations` is written only in the batch-error transcript branch;
  normal successful rounds lose the alias→canonical record.
- **Year-scale evidence is source-verified, not re-run.** A live 365-day
  dispatcher year costs ~10 s+/simulated day in this environment. The report
  uses fixed-seed `--seed 1` probes plus the committed seed-1 reference artifact
  (`docs/reference/scripted-year-baseline.json`); see
  [verification.md](verification.md).

## Evidence summary

| Stage | Check | Result | Evidence |
|---|---|---|---|
| 1. Perturbation contract | `applyPromptPerturbation` leaves state untouched | PASS | `probes/probe-02-tool-list-reversibility.seed1.out` |
| 1. Perturbation contract | `Available tools` rewrite is lossless | FAIL (H3) | `probes/probe-03-prompt-surface.seed1.out` |
| 2. Renamed tool list | 520-name alias round trip, no collisions | PASS | `probes/probe-02-tool-list-reversibility.seed1.out` |
| 2. Renamed tool list | Prompt/alert names stay consistent | FAIL (H3) | `probes/probe-03-prompt-surface.seed1.out`, `probes/probe-01-roundtrip-provider-day.seed1.out` |
| 3. Call translation | Tool name and argument fields restored exactly | PASS | `probes/probe-02-tool-list-reversibility.seed1.out` |
| 4. Dispatcher execution | Canonical call reaches `invokeTool` and mutates state | PASS | `probes/probe-01-roundtrip-provider-day.seed1.out` |
| 4. Dispatcher execution | Translation evidence recorded in transcript | FAIL (M1) | `probes/probe-01-roundtrip-provider-day.seed1.out` |
| 5. Round trip | Baseline vs renamed canonical state equal at seed 1 | PASS | `probes/probe-01-roundtrip-provider-day.seed1.out` |
| 6. Verifier | Independent parity recomputation available and wired | FAIL (H1) | `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` |
| 7. Settlement | Cash, NAV, work orders and outcomes match | PASS (1-day probe) | `probes/probe-01-roundtrip-provider-day.seed1.out` |
| 7. Settlement | Public `run` CLI reaches the perturbation path | FAIL (H2) | `src/farmbench/cli/commands/run.ts#runRunCommand` |
| 8. Evidence and settlement | Named probe shows same canonical settlement | PASS with caveats | `probes/probe-01-roundtrip-provider-day.seed1.out` |

## Report contents

- [verification.md](verification.md) — evidence classes, probes, anchors, environment limits
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [01-perturbation-contract.md](01-perturbation-contract.md)
- [02-renamed-tool-list.md](02-renamed-tool-list.md)
- [03-call-translation.md](03-call-translation.md)
- [04-dispatcher-execution.md](04-dispatcher-execution.md)
- [05-round-trip.md](05-round-trip.md)
- [06-verifier.md](06-verifier.md)
- [07-settlement.md](07-settlement.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)

## Method

- Evidence classes: `source-verified` for the code path and doc anchors;
  `runtime-probed` for the fixed-seed probes listed in `probes/`.
- No live model provider was invoked (no operator authorization).
- Every cited `src/...ts#symbol` was traced to a live caller; every
  `lat.md/...` reference was checked against the current documentation tree.
