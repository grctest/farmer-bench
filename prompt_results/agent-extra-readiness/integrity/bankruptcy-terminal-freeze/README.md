# Bankruptcy terminal freeze farmer

Audit lens: bankruptcy freezes settlement and blocks post-termination calls **identically** in snapshots, dispatcher and scoring, observably and correctly through the public tool surface.

- Prompt: `prompts/extra-prompts/integrity/13-bankruptcy-terminal-freeze-farmer.md`
- Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed** (no bun test / check chain / model provider / lat CLI authorized). Evidence is source-verified and committed-artifact only.
- Overall verdict: **Partially functional -> Partially functional** (unchanged)
- Enhancement pass: every finding re-derived from current source - 3 confirmed, 0 corrected, 0 invalidated, 0 new. F13-2's fix was improved: the named `registeredReadOnlyToolNames()` helper does not exist, and widening `availableTools` would break the provider's bankruptcy exit unless `providers/session.ts:553,1115` switch to `isBankrupt` in the same commit. Runtime not re-probed.

## Technical result

The terminal-freeze contract is implemented and internally consistent for the four authorities the prompt names:

- `bankruptcyReason` is the single trigger and `isBankrupt` is derived from it (`src/farmbench/engine/scoring.ts:786`, `:1516`).
- Scoring is bankruptcy-authoritative: a caller-supplied `completed` cannot select the holding basis (`src/farmbench/engine/scoring.ts:1034`).
- The dispatcher blocks every non-`reflect`, non-`get_` call once terminated (`src/farmbench/runner/dispatcher.ts:1196`, `src/farmbench/runner/invoke-guards.ts:18`).
- The persisted snapshot and the observation both use the forced basis (`src/farmbench/engine/facade.ts:400`, `src/farmbench/engine/observe.ts:3273`).
- The clock and the engine tick freeze: `runTick` returns the run unchanged when bankrupt (`src/farmbench/engine/facade.ts:340`), the phase cascade breaks (`src/farmbench/runner/dispatcher.ts:1394`), and multi-day sleep stops (`src/farmbench/runner/phase-advance.ts:319`).

## Economic result

Not the target of this lens. The bankruptcy outcome is settled on the forced-liquidation basis and terminal settlement is posted only on that basis (`src/farmbench/season/attempt.ts:155`), so a bankrupt year is priced honestly. Profitability of the fixed-seed year was not measured.

## Gaps (why not "Fully functional")

- **Medium** – the terminated-run predicate is name-prefix based, so the paid `get_*` mutation `get_advice` is admitted after bankruptcy and can debit cash, post a ledger entry and consume owner hours (see `findings-and-fixes.md` F13-1).
- **Low** – `availableTools()` advertises an empty tool list after bankruptcy even though `reflect` and `get_*` reads remain callable, so the advertised surface disagrees with the guard (F13-2).
- **Low** – no stage doc could be runtime-probed; the fixed-seed dispatcher behaviour is asserted from source and committed unit specs only (F13-3 is a verification caveat, not a code defect).

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) | Works |
| 2 Trigger | [stage-02-trigger.md](stage-02-trigger.md) | Works |
| 3 Settlement freeze | [stage-03-settlement-freeze.md](stage-03-settlement-freeze.md) | Partial (paid `get_*` gap) |
| 4 Dispatcher block | [stage-04-dispatcher-block.md](stage-04-dispatcher-block.md) | Partial (name-prefix predicate) |
| 5 Snapshot freeze | [stage-05-snapshot-freeze.md](stage-05-snapshot-freeze.md) | Works |
| 6 Caller override probe | [stage-06-caller-override.md](stage-06-caller-override.md) | Works |
| 7 Consistency probe | [stage-07-consistency.md](stage-07-consistency.md) | Works |
| 8 Evidence and settlement | [stage-08-evidence.md](stage-08-evidence.md) | Works (not re-probed) |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
