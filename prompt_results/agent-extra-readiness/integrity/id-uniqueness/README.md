# Id-uniqueness farmer — readiness audit index

Scope: one narrow systems lens — **does collision-free id uniqueness across the twelve id collections plus machine/operator ids hold after sell/re-buy pivots that reuse array lengths, through the public tool surface and the 365-day season?** The audit drives fixed `--seed 1` dispatcher runs that cull livestock and sell/re-buy machines, snapshots every id set at each validated tick, calls `assertStateInvariants`, and checks every documented id helper for a live caller. It does not audit broad profitability, home life, or succession. Every claim below was derived from a probe actually executed (see below) or a live-caller chain verified with grep/read; no result was hand-authored.

## Probe setup

All probes ran with `export PATH="/workspace/.tools:$PATH"` (Bun 1.4.4; the default `bun` is broken) and `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-integrity-03` (unique per probe). Probe scripts live in `.audit-probe-work/id-uniqueness/` and import the live `src/` tree; `src/`, `tests/`, and `lat.md/` were not modified. The first `smoke` invocation aborted once with `SIGABRT` (transient workspace EIO / concurrent external edit) and succeeded on immediate retry; no source edit was made. No live model provider was invoked.

| Probe | Command | Observed |
|---|---|---|
| Environment smoke | `bun run farmbench smoke --seed 1` | exit 0 on retry; 4 phases, `stateHash e4f7b0d0…` |
| Baseline snapshot | `bun .audit-probe-work/id-uniqueness/baseline.ts` | 1 field `F-001`, 10 named machines, 1 herd `H-001`, 4 lots `L-001..004`, 0 apiary/orders/notices; cash 10,000,000¢; 408 tools; invariant ok |
| Sell pivot + re-buy collision | `bun …/pivot.ts` (P1) | buy `beef_cow_calf`→`H-002`; cull `H-001`; buy `sheep`→`H-002` again; `livestock=[H-002,H-002]`; invariant throws `state contains duplicate herd IDs`; `end_phase` **throws** the same |
| Machine recycle pivot | `bun …/pivot.ts` (P2) | buy `row_hoe`→`M-11`; sell→removed; re-buy→`M-11` again; `invariantAfter: "ok"` |
| Notice dedup | `bun …/pivot.ts` (P3) | `uniqueNoticeId('NOTICE-000001', [001,002])`→`NOTICE-000001-2`; after removing `001` from the list→`NOTICE-000001` (base reused) |
| Canonical id format | `bun …/idformat.ts` | `createId('machine',11)`→`M-011`; `parseId('machine','M-11')`→`THROW Expected a machine ID in M-### format` |
| Invariant visibility | `bun …/validatealways.ts` | with `validateAlways` false **and** true: second `buy_livestock` returns `OK`, then `end_phase` throws duplicate-herd error |
| Cross-collection / referential | `bun …/crosscollection.ts` | cross-collection id reuse and a work order referencing `M-DOES-NOT-EXIST` both **PASS** the invariant; within-machine duplicate correctly throws |
| Full 365-day season with machine pivot | `bun …/fullseason.ts` | 0→1460 ticks, 1095 dispatcher snapshots, `invariantFailures: 0`, `crossDupeTicks: 0`, 457 notices, terminal hash `9abcbfa9…` |
| CLI no-op reference | `bun run farmbench run --seed 1` | 1460 steps, `finalHash 284b2217…`, `navCents 22507861` |
| Live-caller grep | `grep -rn` over `src/ scripts/ tests/` | `parseId`/`idSequence`/`createId` and `assertNoCatalogReferences` have **no** production callers (tests + barrel only); `uniqueNoticeId` has ~25 live `src/` callers |

## Stage documents

1. [Orientation](01-orientation.md) — the twelve collections, the canonical id scheme, and the uniqueness promise each doc makes.
2. [Baseline snapshot](02-baseline-snapshot.md) — the `--seed 1` opening id sets and what the harness records.
3. [Sell pivot](03-sell-pivot.md) — culling a herd and selling a machine so collections shrink and ids are freed.
4. [Re-buy pivot](04-rebuy-pivot.md) — re-buying herd and machine ids; duplicate herd id and recycled machine id observed.
5. [Notice path](05-notice-path.md) — `uniqueNoticeId` live callers, same-tick dedup, and what it does not cover.
6. [Cross-collection check](06-cross-collection-check.md) — what `assertUniqueIds` actually enforces vs. global uniqueness and referential integrity.
7. [Per-tick invariant](07-per-tick-invariant.md) — where invariant checks fire, how a duplicate surfaces (or does not) in a tool result, and the full-year result.
8. [Evidence and settlement](08-evidence-and-settlement.md) — the 365-day observable record, terminal hash, and settlement integrity.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `buyLivestock` mints `H-${livestock.length+1}`; a cull/re-buy pivot produces two `H-002` herds and the next `end_phase` throws `state contains duplicate herd IDs`.
2. **High** — a bought machine id `M-11` is silently recycled after sell/re-buy and `assertStateInvariants` reports `ok`; no lifetime-unique allocator exists.
3. **High** — the documented canonical ID scheme (`ID_PREFIXES`/`createId`/`parseId`/`idSequence`) has no production caller, and minted ids are not even canonical (`M-11` vs `M-011`).

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/core-primitives.md#Identifiers`, `lat.md/invariants.md#Invariant hub`, `lat.md/state-seams.md#Catalog references`, `lat.md/simulation.md#Farm state and invariants`, `lat.md/architecture.md#Run lifecycle`, `lat.md/tools.md#Agent tools`, `lat.md/tool-catalog.md#Machinery and labor`, `lat.md/machinery-labor.md#Acquisition and auctions`, `lat.md/livestock.md#Herds`, `lat.md/agent-readiness.md#V3 findings remediation`, `lat.md/finance.md#Ledger`.
