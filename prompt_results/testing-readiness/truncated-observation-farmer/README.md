# Testing prompt: The truncated-observation farmer

Audit of `prompts/testing_prompts/46-truncated-observation-farmer.md` against the current tree and a fixed-seed (`seed 1`) local probe. Re-derived on 2026-12-29. No live model provider was invoked.

## Verdict

**Post-implementation verdict: Ready — all six findings enforced and verified (2026-12-31).** See the Implementation status section of [findings-and-fixes.md](findings-and-fixes.md) and the re-run evidence in [verification.md](verification.md).

### Pre-fix audit verdict (preserved)

**Partial — not ready.** Severity ranking and the 12,000-character budget work, and standard enabling tools survive the 200-name slice. Three gaps break the promised containment under a noisy farm:

- The prompt-side 25-notice cap slices by lexicographic notice id (`slice(-25)`), not severity. A high-severity `MACHINE_BREAKDOWN` notice inserted early is dropped in favour of low-severity `FUEL_RESERVE_LOW` notices; `NoticeObservation` carries no severity field at all.
- The 4,000-character floor is not a guarantee. Under the flooded state the errored-floor payload alone is 5,709 characters, so `truncatePromptToFloor` returns `null`, `buildDayPrompt` leaves a 95,034-character prompt with `overflow: true` and no marker, and `runProviderDay` returns `context_overflow`.
- Whenever the context source is discovered (not the 12,000 default), `runProviderDay` counts the entire provider tool-schema JSON (1,816,083 chars for 520 tools) against the window, forcing `maxPromptChars = 0` and every prompt onto the 4,000 floor.

## Evidence summary

| Check | Runtime result | Verdict |
|---|---|---|
| 1. Alert ceiling and ranking | 112 alerts (43 high, 11 medium, 58 low); prompt keeps top 25 severity-ranked; payload 8 critical (all high), 8 dropped critical, 7 deadlines, 8 nearest deadlines; dropped critical ids/total and `droppedCriticalEnablingTools` recorded | **pass** |
| 2. Tool-name budget | 520 available tools, 200 names emitted, enabling tools lead the slice; `manage_livestock` / `manage_fish_pond` / `repair_machine` all present; `(+320 more in native schemas)` | **pass** with caveat (`manage_poultry action=register` never prioritised) |
| 3. Notice cap (severity) | 150 notices → 100 observation → 25 prompt (`NOT-125`..`NOT-149`); early high-severity `MACHINE_BREAKDOWN` dropped; when inserted last it survives | **fail** |
| 4. Character floor | 12,000 budget respected (`11,999`); 4,000 floor honoured when payload fits (`3,999`, marker); under flood payload 5,709 → `null` → `overflow` / `context_overflow` | **fail** (flood) / pass (light) |
| 5. Reachability and replay | `criticalEnablingTools` and `droppedCritical` carry the remedies; enabling tools in the slice; transcript records `truncated`, `criticalAlertsDropped`, `droppedCriticalEnablingTools` | **partial** (embedded-action tool skipped; head cut can bisect tool line; totals not in transcript) |

## Report contents

- [verification.md](verification.md) — static anchors, evidence classes and probe invocation
- [01-alert-ceiling-and-ranking.md](01-alert-ceiling-and-ranking.md)
- [02-tool-name-budget.md](02-tool-name-budget.md)
- [03-notice-cap-and-character-floor.md](03-notice-cap-and-character-floor.md)
- [04-reachability-and-replay-evidence.md](04-reachability-and-replay-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked, symbol-level fixes
- [probe-truncated-observation.seed1.ts](probe-truncated-observation.seed1.ts) / [.out](probe-truncated-observation.seed1.out) — fixed-seed probe and raw output

## Method and evidence classes

- `runtime-probed` — fixed-seed (`seed 1`) probe executed against the local engine, `buildDayPrompt`, `truncatePromptToFloor` and a stubbed `runProviderDay`. The stub returns no tool calls; no live provider was called. Raw output is in `probe-truncated-observation.seed1.out`.
- `source-verified` — symbol and file anchors checked in the current tree.
- The probe used `createRun({ seed: '1' })`, the 4-phase/365-day clock, and additive synthetic events/notices/ponds applied to a copy of `state`. No engine, test, catalog or golden file was modified.
- Score effects: none. Prompt shaping and observability are prompt-only; the probe never mutated canonical farm state, so NAV/scoring is unchanged.


- Evidence classes: `source-verified` for all checks in this pass; no `runtime-probed` claims were made.
- Every cited `src/...ts#symbol` was checked for file presence, symbol presence, export status and identifier occurrences across `src/`.
- Every cited `lat.md/...` path and `#Heading` anchor was checked against the current documentation tree.
