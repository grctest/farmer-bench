# Stage 4 — Growth window

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source** (F14-06 re-verified fixed).

## Scope

`advance_aquaculture_night` through the canonical tick, not merely its night-phase registration; 120-day growth, mortality/survival, health, season notices, year-boundary arithmetic, and whether any agent action keeps the cycle viable.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `advance_aquaculture_night` registered once with `previewOnly: true`. | `src/farmbench/tools/registry/crop-animal-expansion.ts:701-712` | source-verified | Pass |
| Reachable | Read-only preview tool cannot double-advance a live session; canonical tick owns growth. | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/systems.ts#createStandardSystems` | source-verified | Pass |
| Executed | Night aquaculture pass advances `growthDays`, mortality and health from pond state. | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` | source-verified | Pass |
| Effective | `FISH_GROWTH_DAYS=120` drives `daysRemaining`, maturity and growth factor; drought-bounded water affects health. | `animal-enterprises.ts#FISH_GROWTH_DAYS:48` / `#fishPondStatus:309-328` | source-verified | Pass |
| Observable / recoverable | Season notices (`pondActionInSeason`) and days-to-maturity disclosed in status. | `animal-enterprises.ts#fishPondStatus` | source-verified | Pass |
| Settled / durable | Growth/mortality persisted and invariant-bounded (`growth > FISH_GROWTH_DAYS`). | `src/farmbench/engine/state/invariants-extra.ts:222` | source-verified | Pass |
| Repeatable / economical | Second growth cycle structurally available; profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `advance_aquaculture_night` (preview only).
- **Registration / availability predicate:** night-phase registration; canonical tick is live owner.
- **Handler:** preview projects next state without mutation; live tick advances pond.
- **Engine mutation:** growth days, mortality, health, water delivered persisted in tick.
- **Scheduler / Night caller:** `runTick` with standard system set; no extra caller double-advances.
- **Persisted state / invariants:** bounded growth and integer deaths.
- **Observation / alert:** season/maturity notices with enabling tools.
- **Ledger / NAV / settlement:** no settlement until harvest.

## Positive path

Advance 120 days; assert `growthDays` reaches maturity with integer survival and grade-A eligibility.

## Negative / guard path

Invoke the preview night tool and assert state unchanged (no double-advance); year-boundary arithmetic stays bounded.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/animal-enterprises.ts#sellFish`, `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`, `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`. Historical stage analysis above is retained; no runtime probe was run.
