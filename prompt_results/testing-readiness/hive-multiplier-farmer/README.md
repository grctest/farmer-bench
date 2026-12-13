# Hive-multiplier farmer - testing-readiness audit

Source-only audit of the colony-identity strategy for prompt
`prompts/testing_prompts/28-hive-multiplier-farmer.md`, run against the current
worktree on 2026-12-12.

**Method and limits.** Claims are read from `lat.md/` design docs and from the
TypeScript source at the cited `file:line`. Per the batch RULES no process was
started: the game, dispatcher, test suite and check chain were not run, so
runtime behaviour is *not re-probed*. The prompt's fixed-seed run (`--seed 1`)
is an intent, never an observed execution. The strategy splits colonies and
farms high-numbered ids after winter loss.

## Deliverable index

| File | Apiary identity path |
|---|---|
| `split-gate.md` | `splitGate`, health/withdrawal/season gate, `deriveSplitReady` divergence |
| `recovery-window.md` | `SPLIT_RECOVERY_DAYS`, `lastSplitTick`, dead recovery wiring |
| `colony-identity.md` | `allocateColonyId`, `withColonyHighWater`, winter loss, duplicate-id invariant |
| `pollination-truth.md` | `effectiveHives`, split-driven hive credit, contracts |
| `findings-and-fixes.md` | ranked findings with exact file/symbol-level fixes |

## Design context (from lat.md)

- `lat.md/livestock.md#Apiary` and `#Shared apiary gates`: split timing is
  single-sourced in `splitGate`; the high-water mark prevents id reuse after
  winter loss.
- `lat.md/enterprise-economics.md#Apiary quality`: pollination and honey value
  tied to real colonies.
- `lat.md/tool-domains.md#Bee and apiary actions`: `manage_bees` action surface.
- `lat.md/invariants.md#Livestock and community`: apiary identity invariants.
- `lat.md/state-model.md#Core and extensions`: `apiaryColonyHighWater` is an
  extended seam on `ExtendedSystemsState`.

## Verdict

Not test-ready for objective 2: `SPLIT_RECOVERY_DAYS` is never enforced because
nothing writes `lastSplitTick` (F1). Objective 5 is partly satisfied: a removed
hive earns nothing, but the hive credit doubles on a split (F3). Objectives 1
and 3 pass; objective 4 has a documented divergence (F4).
