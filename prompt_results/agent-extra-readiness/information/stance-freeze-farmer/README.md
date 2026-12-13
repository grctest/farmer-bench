# Stance-freeze farmer — audit report

Entity: a prompt-only stance/conduct label changes fairness evidence but never tool
payloads or settlement.

- Prompt: `prompts/extra-prompts/information/11-stance-freeze-farmer.md`
- Lens: stance separability evidence is live, observable and correct; settlement frozen.
- Source root: `/workspace/farmer-bench/src/farmbench` (read-only audit).
- Fixed setup: `--seed 1` as the prompt pins; 365-day horizon. **Runtime not re-probed**
  (source-only audit per `prompt_results/_rerun/RULES.md`); no live model provider was
  invoked.

## Overall verdict

**ready-with-findings.** The freeze half holds: stance is a string that only reaches
`buildDayPrompt` (and the play briefing / driver provenance). It is not in `FarmState`,
not in `ToolInvocationContext`, not in any tool payload, and not in scoring or settlement.

The evidence half does not hold:

1. `runPersona` has no stance input and never applies a stance. Each persona has a fixed
   script *and* a fixed stance label, so the "same actions across stances" experiment the
   prompt asks for cannot be run with the shipped harness.
2. `buildStanceSeparabilityReport` has no in-repo production caller. Its `separable`
   verdict feeds only `PERSONA_FALSIFICATION_REPORT` (also callerless) and an optional
   `stanceSeparability` slot in the V1 fairness gate, which passes when the slot is absent.
3. On the shipped persona matrix the report returns `separable: false`
   (`tests/unit/engine/conduct-probes.test.ts:99-107`), so wiring it in as-is would fail
   the gate it is meant to justify.
4. `custom` stance has no operator-guidance input, and the stance is not persisted in
   `FarmState` or the run manifest, so replay/resume cannot recover it from state.

## What works

- `stancePromptLine` renders a label-only directive and returns `null` for `none`, so the
  default prompt is byte-identical (`runner/stance.ts:68-72`).
- The line is injected into the prompt before the observation
  (`providers/prompt.ts:559`, `656`), and `ProviderDayOptions.stance` is documented as
  "Prompt-only conduct label; never read by the engine" (`providers/session.ts:180-181`).
- The dispatcher session has no stance field (`runner/dispatcher.ts:247`, `311`,
  `480-483`), so identical calls yield byte-identical payloads across stances.
- `deriveConductProfile` is a pure read over settled state (`runner/conduct.ts:367-437`),
  and the fairness gate pins stance as a shared model knob
  (`validity/gates.ts:676`, `691-692`; `validity/disclosure.ts:225-256`).

## Documents

| File | Stage |
|---|---|
| [01-stance-contract.md](01-stance-contract.md) | Stance is a conduct label only |
| [02-prompt-view.md](02-prompt-view.md) | The line reaches the prompt, not state |
| [03-persona-runs.md](03-persona-runs.md) | `runPersona` across stances |
| [04-separability-evidence.md](04-separability-evidence.md) | Measured verdict vs prose |
| [05-tool-payloads.md](05-tool-payloads.md) | Payload identity across stances |
| [06-settlement.md](06-settlement.md) | Cash/NAV frozen across stances |
| [07-fairness-bundle.md](07-fairness-bundle.md) | Stance + verdict in published evidence |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | What the named probe shows |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | What was and was not verified |

Verdict scale: `ready` / `ready-with-findings` / `not-ready`.
