# Crop consultant / agronomist (`agronomist`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-11-crop-consultant-agronomist.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

`SPECIALISTS.agronomist = { label: 'Crop consultant', costCents: 15_000, lagDays: 3, accuracy: 0.86, bias: 0.12, conflict: true }` (`src/farmbench/engine/consultation.ts`) - matches the prompt, including the declared conflict of interest.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Discovery | Fully functional | `SPECIALISTS`, `manage_consultation` |
| 2 | Fee/lag | Fully functional | 15,000c, 3-day Night reply (`advanceConsultationNight`) |
| 3 | Accuracy/bias/conflict | Fully functional | 0.86 / 0.12 / conflict true - the conflict is exposed to the agent, and the advice is a suggestion |
| 4 | Topic scope | Fully functional | `crop` topic |
| 5 | Brief/capacity | Fully functional | 24 total, 6 per specialist, 12-char minimum, projection floor 0.5 |
| 6 | Staleness/duplicates | Fully functional | 90-day stale and duplicate windows |
| 7 | Second opinion | Fully functional | `resolveSecondOpinion` |
| 8 | Enabling tool | Fully functional | `consultEnablingTool` |
| 9 | Profit/invariants | Not established | 15,000c vs improved crop decisions needs a run |

## Findings

No material finding. The conflict flag is the notable honesty feature: the agent is told the agronomist may be biased (e.g. toward selling inputs).
Method: [verification.md](verification.md).
