# Information-ROI farmer - fresh audit

Lens: paid information changes a real decision and settlement outcome in a
fixed-seed A/B.

Method: source-only audit against `lat.md` (non-test docs) and the current
source tree. No app run, no dispatcher probe, no live provider: every claim is
file/symbol-verified with a live-caller chain, and runtime behavior (including
the A/B seasons) is marked **not re-probed** (batch rules). Persona: an AI agent
on a fixed seed running a paid-information season against a baseline, buying
through the real tools and diffing cash, NAV and lot choice.

Target: `prompt_results/agent-extra-readiness/information/information-roi-farmer/`

## Verdict

Every purchase tool is real (cash debit, state mutation, information output),
and at least one chain reaches settlement: paid scouting writes the spray-gate
record, and subscriptions can waive fees that exceed their price. Two ROI
weaknesses remain: the free `scout_field` already satisfies the same spray gate
as the paid visit, and the strip-trial variety decision is written to a mirror no
decision tool reads. The A/B settlement diff was not re-probed.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | works |
| 2 Descriptive vs real | [02-descriptive-vs-real.md](02-descriptive-vs-real.md) | works |
| 3 Purchase exposures | [03-purchase-exposures.md](03-purchase-exposures.md) | works |
| 4 Information output | [04-information-output.md](04-information-output.md) | works, free twin |
| 5 Trial output | [05-trial-output.md](05-trial-output.md) | partial - decision mirror dead |
| 6 Decision chain | [06-decision-chain.md](06-decision-chain.md) | partial |
| 7 Settlement diff | [07-settlement-diff.md](07-settlement-diff.md) | not re-probed |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | partial - not re-probed |

Findings: [findings-and-fixes.md](findings-and-fixes.md).

## Shared context

- Value readout: `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`
- Purchase tools: `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`
- Scouting: `src/farmbench/engine/scouting.ts`, free walk in
  `src/farmbench/tools/registry/field-work.ts:698`, spray gate in
  `src/farmbench/tools/registry/field-work-resistance.ts:120-215`
- Trials: `src/farmbench/engine/strip-trials.ts`
- Design docs: `lat.md/tool-catalog.md#Info, compliance, and systems`,
  `lat.md/precision-agronomy.md#Strip trials`,
  `lat.md/information-programs.md#Sensors and subscriptions`
