# At-most-once settlement farmer — readiness audit index

Scope: one narrow systems lens — **can ecosystem credits be paid twice by the explicit `settle_ecosystem_credits` tool and the Night auto-settlement path?** The audit runs a fixed `--seed 1` season through the public dispatcher, drives a verified ecosystem record through the explicit tool, advances past contract end so the Night path also touches it, and reads the ledger for duplicate `credits settled` postings. It does not audit broad profitability, crop/livestock production, wool payouts, one-time energy claims, or owner life/succession.

## Probe setup

All observed results below came from actually running the repository through its public tool surface with the working Bun at `/workspace/.tools/bun` (default `bun` in PATH is broken). `node_modules` was verified first with `bun run farmbench smoke --seed 1` (exit 0, `smoke_completed`, 4 phases, final hash `e4f7b0d0…`). Every probe exported `PATH="/workspace/.tools:$PATH"` and `FARMBENCH_DATA_DIR=/tmp/opencode/probe-integrity-05`. No live model provider was invoked. Probe scripts were written outside the repository (`/tmp/opencode/probe-integrity-05/` and `/workspace/.opencode-probe-integrity-05/`); no `src/`, `tests/`, or `lat.md/` file was modified.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Smoke | `bun run farmbench smoke --seed 1` | exit 0; `smoke_completed`, `phasesAdvanced: 4`, hash `e4f7b0d0…` |
| Orientation | `bun /tmp/opencode/probe-integrity-05/probe-01-orientation.ts` | `ruleset: standard`; 3 catalog programs; no ecosystem records at open; `list_tools` returns `ok:false` |
| Tool discovery | `bun /tmp/opencode/probe-integrity-05/probe-02-discover.ts` | `get_ecosystem_markets`, `enroll_ecosystem_market`, `verify_ecosystem_credits`, `settle_ecosystem_credits` all registered; zero literal `ecosystem` hits in `get_observation` |
| Explicit + idempotency | `bun /tmp/opencode/probe-integrity-05/probe-03-explicit.ts` | enroll `ECO-0-1-1` 10 ac → 360 credits; settle `OK`, `324000` cents; second settle `ALREADY_SETTLED`; one `Ecosystem credits ECO-0-1-1` posting; `other_income +324000`; post-settle `navCents: 321500` |
| Dual path (explicit first) | `bun /tmp/opencode/probe-integrity-05/probe-04-dual.ts standard yes 4500` | 4500 ticks → record `expired`, note preserved, **1** settlement posting, `autoSettlePostings: []` |
| Dual path (Night only) | `bun /tmp/opencode/probe-integrity-05/probe-04-dual.ts standard no 4500` | record `expired`, **0** settlement postings, `other_income 0`, notice `ECOSYSTEM_RECORD_EXPIRED` only |
| Lifecycle guard (focused) | `bun /workspace/.opencode-probe-integrity-05/probe-05-lifecycle-guard.ts` | no programs → no pay; programs supplied → `Auto-settle ecosystem credits ECO-0-1-1` `324000` + `ECOSYSTEM_CREDITS_SETTLED` + note; note present → no second pay |
| 365-day evidence + comparator | `bun /workspace/.opencode-probe-integrity-05/probe-06-year-and-comparator.ts` | 1460 ticks, 1 settlement posting, `otherIncomeDeltaCents: 324000`, phantom `navCents 321500`; `convert_field_to_energy` → `INSUFFICIENT_FUNDS`, `settle_energy_contracts` → `NO_ENERGY_SITES` |
| System wiring | `bun /workspace/.opencode-probe-integrity-05/probe-07-wiring.ts` | `standardKeys: ['climateCatalog']`; `realismKeys` also include `ecosystemPrograms` |

A realism-v1 end-to-end advance (`probe-04-dual.ts realism_v1 no 4500`) was attempted but exceeded a 300 s shell timeout (grid ticks); it is recorded as a blocker, not a result.

## Stage documents

1. [Orientation](01-orientation.md) — eligible verified records and what the agent can see.
2. [Explicit settlement](02-explicit-settlement.md) — the `settle_ecosystem_credits` tool, payment and note.
3. [Night auto-settlement](03-night-auto-settlement.md) — the `financial-lifecycle.ts` path and its wiring.
4. [Record-completion guard](04-record-completion-guard.md) — the `note: 'credits settled'` marker.
5. [Dual-path probe](05-dual-path-probe.md) — both paths on one record, postings and cash counted.
6. [Related controls](06-related-controls.md) — `claimPayoutCents` and `settleEnergyContracts` comparators.
7. [Ledger reconciliation](07-ledger-reconciliation.md) — cash and `other_income` exactly once.
8. [Evidence and settlement](08-evidence-and-settlement.md) — fixed-seed 365-day evidence.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `catalogSystemOptions` passes `ecosystemPrograms` only to `realism_v1`, so Night auto-settlement is dead in the default `standard` ruleset; a verified record expires unpaid in the seed-1 season.
2. **High** — `ecosystemNavCents` ignores the `credits settled` note, so a paid record still reports `navCents: 321500` to the agent after cash moved once.
3. **High** — the explicit tool issues the entire multi-year contract's credits on first verification; the per-year helper `verifyEcosystemCreditsForYear` has no live caller.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/marketing-channels.md#Ecosystem markets`, `lat.md/finance-night.md#Lifecycle and household`, `lat.md/enterprise-economics.md#Diversified enterprises`, `lat.md/finance.md#Night settlement`, `lat.md/finance.md#Ledger`, `lat.md/simulation.md#Tick ordering`, `lat.md/tools.md#Dispatcher sessions`, `lat.md/tool-catalog.md#Info, compliance, and systems`, `lat.md/design-decisions.md#Hash order`, `lat.md/invariants.md#Invariant hub`, `lat.md/navigation.md#Domain systems`.
