# Domain-activation tick-set farmer - audit index

Prompt: `prompts/extra-prompts/interaction/01-domain-activation-tick-set-farmer.md`
Project: FarmBench at `/workspace/farmer-bench`
Lens: adding an enterprise grows the active-domain set but never the tick-system set.

Source-only audit. No app, dispatcher probe, model provider or test suite was run
(no runtime probe was authorized for this batch); every runtime-dependent claim is
marked **not re-probed**.

## Verdict

**PASS on the core invariance, with findings.**
`activeDomains` is derived live from state presence and grows through real tool
mutations, while `createStandardSystems`/`standardSystemNames` are pure functions of
catalog/run options that never read domains; `assertSameSystemSet` is enforced on
the live session tick. Two high-severity gaps remain: the observation's `systems`
field is a *domain-derived reconstruction* that changes exactly when the real set
does not (and the option to override it has no caller), and
`assertDomainCapabilities` is a tautology that cannot fail.

Severity counts: 2 high, 2 medium, 2 low (see `findings-and-fixes.md`).

## Stage index

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | partial |
| 2 | Domain derivation | [02-domain-derivation.md](02-domain-derivation.md) | ready |
| 3 | Capability validation | [03-capability-validation.md](03-capability-validation.md) | broken (tautology) |
| 4 | Enterprise addition | [04-enterprise-addition.md](04-enterprise-addition.md) | ready with caveats |
| 5 | System-set construction | [05-system-set-construction.md](05-system-set-construction.md) | ready |
| 6 | Tick-set assertion | [06-tick-set-assertion.md](06-tick-set-assertion.md) | ready |
| 7 | Comparability | [07-comparability.md](07-comparability.md) | ready with caveats |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | partial / not re-probed |

Ranked findings with file/symbol fixes: [findings-and-fixes.md](findings-and-fixes.md).
Claims verified versus not verified, with the queries used: [verification.md](verification.md).

## Design sources

- `lat.md/state-model.md` (Active domains)
- `lat.md/simulation.md` (Phase clock, Tick ordering, Determinism)
- `lat.md/architecture.md` (Rulesets and comparability)
- `lat.md/catalog-domains.md` (catalog contract)
- `lat.md/scheduler.md` (read only where activation touches dispatch)
- `README.md` (project overview)

## Key source files

- `src/farmbench/engine/active-domains.ts`
- `src/farmbench/engine/systems.ts`, `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/facade.ts`, `src/farmbench/runner/dispatcher.ts`,
  `src/farmbench/runner/phase-advance.ts`
- `src/farmbench/engine/observe.ts`, `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/livestock/*`, `src/farmbench/tools/registry/crop-animal-expansion.ts`,
  `src/farmbench/tools/registry/compliance.ts`

## Fixed setup for any future runtime probe

Seed `1` (`--seed 1`), one ruleset (`realism_v1`, forced by
`resolveRunConfig`), canonical opening `standard`, 365-day horizon (1,460 ticks).
None of it was executed in this audit.
