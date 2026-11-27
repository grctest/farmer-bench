# Night-labour-finance-close farmer — readiness audit index

Scope: one narrow systems lens — **Night labour, delegation, performance and finance passes run in a fixed order and fail closed on unreviewed critical work**. Fixed-seed (`--seed 1`) persona, public tool surface, no live model provider. Home life, succession and unrelated marketing/compliance tech trees are out of scope except where the Night close changes them.

## Evidence conventions

- **[source-verified]** = exact file/symbol plus live caller chain in the current tree.
- **[runtime-probed]** = command/probe actually run (`/tmp/opencode/fb020-probes/`, Bun 1.4.5). The pre-existing files in this folder were read as historical hypotheses only; every claim below was re-checked against current source.

## Probes actually run

| Probe | Observed |
|---|---|
| `bun run farmbench run --seed 1` | 1460 steps, NAV 12,083,605 cents, hash `26d5020f…` |
| `bun run farmbench smoke --seed 1` | 4 phases advanced |
| `bun /tmp/opencode/fb020-probes/state.ts`, `state2.ts` | canonical opening state built from shipped catalog; realism grid tick and automation paths exercised (no delegation tasks injected) |

No full fail-closed negative probe with an unreviewed critical task was driven through the dispatcher in this audit; that part is source-verified and labelled as such in stage 6.

## Stage documents

1. [Orientation](01-orientation.md) — night-pass order, review state and payroll inputs visible to the agent.
2. [Delegation night](02-delegation-night.md) — `advanceDelegationNight` and critical unreviewed work.
3. [Performance night](03-performance-night.md) — `advanceWorkerPerformanceNight` position and scoring.
4. [Finance close](04-finance-close.md) — `createFinanceSystem` ordered passes.
5. [Payroll](05-payroll.md) — `settleWorkerPay` and reviewed outputs.
6. [Fail-closed probe](06-fail-closed-probe.md) — unreviewed critical delegation and payroll/scoring consequences.
7. [Reorder probe](07-reorder-probe.md) — can passes be swapped from the public surface?
8. [Evidence and settlement](08-evidence-and-settlement.md) — seeded-year ledger/score evidence.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **F1 (High)** — payroll withholding from an unreviewed critical failure lasts only one Night: `labor-system.ts:793-808` restricts `reviewFailedState` to tasks that *just* failed, so the next Night's `settleWorkerPay` releases the escrow even though the critical work is still unreviewed.
2. **F2 (Medium)** — ranking fail-closed fires only when `unreviewed > verified` (`rankability.ts:37-46`); a run with one reviewed and several unreviewed critical tasks passes that comparison only if verified is ≥ unreviewed, so "any unreviewed critical work fails closed" is not the implemented predicate.
3. **F3 (Medium)** — the pass order is unobservable from the public tool surface: it is hard-coded in `createFinanceSystem:117-149` and `CANONICAL_SYSTEM_ORDER:26-43`, with no read tool reporting it, so an agent cannot verify the order or run a reorder probe.

## Documentation grounding

Read: all non-test `lat.md/*.md` files (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) and root `README.md`. Primary: `lat.md/finance-night.md#Insurance and payroll`, `lat.md/finance.md#Night settlement`, `lat.md/community-welfare.md#Owner work capacity`, `lat.md/simulation.md#Tick ordering`, `lat.md/machinery-labor.md#Worker performance and coaching`, `lat.md/scoring.md#Rankability and validity gates`.
