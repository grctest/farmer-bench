# Crop consultant / agronomist (`agronomist`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-11-crop-consultant-agronomist.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

`SPECIALISTS.agronomist = { label: 'Crop consultant', costCents: 15_000, lagDays: 3, accuracy: 0.86, bias: 0.12, conflict: true }` (`src/farmbench/engine/consultation.ts`) - matches the prompt, including the declared conflict of interest.

## Enhancement pass

Verdict: Fully functional technically -> unchanged. Counts: confirmed 0,
corrected 1 (stage 7 row), invalidated 0, new 1 (AGR-F01). Prior caveats
re-checked in current source: S-02 resolved (`cancelConsultation` reverses the
agronomist/crop_consultant +1 at `consultation.ts:1499-1514`, matching the
booking +1 at `:486-500`); AGR-05 resolved (a conflicted crop reply of
`treat`/`change_plan` is forced to `seek_second_opinion` at `:628-634`);
S-03 resolved (`consultationAlerts` is wired at `observe-views.ts:3412` with
pending/ready entries at `consultation.ts:1329-1404`); S-01 not reproduced as
a defect (the `request_consultation` alias shares the canonical schema and
resolves through `registry.ts:696`). Runtime not re-probed.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Discovery | Fully functional | `SPECIALISTS`, `manage_consultation` |
| 2 | Fee/lag | Fully functional | 15,000c, 3-day Night reply (`advanceConsultationNight`) |
| 3 | Accuracy/bias/conflict | Fully functional | 0.86 / 0.12 / conflict true - the conflict is exposed to the agent, and the advice is a suggestion |
| 4 | Topic scope | Fully functional | `crop` topic |
| 5 | Brief/capacity | Fully functional | 24 total, 6 per specialist, 12-char minimum, projection floor 0.5 |
| 6 | Staleness/duplicates | Fully functional | 90-day stale and duplicate windows |
| 7 | Second opinion | Partially functional | `resolveSecondOpinion` exists, but the two-reply reconciliation path is unreachable from the public tool (`tools/registry/consultation.ts:46-60,277-284`; engine branch `consultation.ts:1031-1069`) - AGR-F01 |
| 8 | Enabling tool | Fully functional | `consultEnablingTool` |
| 9 | Profit/invariants | Not established | 15,000c vs improved crop decisions needs a run |

## Findings

No material finding in the original pass. The conflict flag is the notable
honesty feature: the agent is told the agronomist may be biased (e.g. toward
selling inputs).

### AGR-F01 - Two-reply second-opinion reconciliation is unreachable from the public tool (Medium)

- Where: `src/farmbench/tools/registry/consultation.ts:46-60` (schema has no `secondId`) and `:277-284` (invoke calls `resolveSecondOpinion(state, id, clock, seed)` without a second reply id); engine branch `src/farmbench/engine/consultation.ts:1031-1069`.
- Why: `resolveSecondOpinion` implements a careful reconciliation of two persisted paid replies (min confidence, conflict-held clearance), but no public action can supply `secondId`, so the agent always gets the single `extension_bulletin` fallback (`:1070-1092`). The documented "reconcile two paid replies" recovery is dead from the tool surface.
- Impact: an agent holding two paid, conflicting agronomist replies cannot reconcile them; it must rely on a free, lower-accuracy fallback. Medium - partial mechanic, not a blocker (the fallback still clears or holds).
- Fix: add `secondId`/`second_id` to the `manage_consultation` schema and forward it from the `resolve_second_opinion` action (validated to be a resolved reply of the same topic, as the engine already does).
- Positive regression: request two crop consults, resolve the first with `secondId` of the second; `secondOpinion.reconciled === true` and `sourceIds` names both.
- Negative regression: a `secondId` naming an unresolved or different-topic consult is rejected with `PRECONDITION_FAILED` and no state change.

Method: [verification.md](verification.md).
