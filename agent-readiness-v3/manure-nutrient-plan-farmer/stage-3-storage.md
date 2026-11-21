# Stage 3 - Storage

## Intended behavior

An optional storage seam tracks physical fill volume from herd output, draws down today's applications, charges overflow, and cures compost ([environmental-systems#Manure storage and valorization](../../lat.md/environmental-systems.md)). `registerManureFacility`, `dailyManureKg`, `advanceManureStorageNight`, and `manureAlerts` are the named symbols.

## What works now (seed-1 verified)

- `manage_manure register` adds a priced-kind facility record on `extendedSystems.manureStorage`. With a 40-head dairy herd and two facilities registered, `status` reported `dailyGenerationKg: 401` and per-facility `levelKg/capacityKg/daysToFull`.
- Night fill/drawdown is live: `advanceManureStorageNight` is called from `createFinanceSystem` at `src/farmbench/engine/finance-system.ts:120`. It computes `generation = dailyManureKg / facilityCount` and `drawdown = appliedTodayKg / facilityCount`, where drawdown reads the compliance `manureApplicationRecords` for the current day (`manure-storage.ts:217-251`). Probe: a 100 kg pit hit `levelKg: 100` (clamped) and emitted 2 `MANURE_OVERFLOW` notices over two nights; a 500 kg pit flagged `daysToFull: 13` and produced a `manure:full:TINY` alert.
- Overflow settlement is real: each overflow posts a balanced `fines`/`cash` ledger debit of `MANURE_STORAGE_KINDS[kind].overflowFineCents` (pit 12,000c / lagoon 18,000c / stockpile 8,000c, `manure-storage.ts:22-26,256-279`).
- Compost curing works end-to-end (probe): `pile` moved 500 kg feedstock into a windrow; the first `turn` on the build day returned `PREREQUISITE` (7-day gate at `:489-493`); turns on days 11, 19, 27 raised `turnCount` to 3; after >=60 days the Night pass set `cured: true`, `temperatureC: 58` (`:282-309`).
- State validation is wired: `assertManureStorageState` (`invariants-extra.ts:942`) is called from the invariant hub (`invariants.ts:132`).

## What is broken / missing now

**Registration is not priced (F3, doc/code drift).** `registerManureFacility` returns `data: { id: facilityId, costCents: 0 }` and never posts a ledger entry (`manure-storage.ts:202-213`). `lat.md/environmental-systems.md:33` says it "adds a priced pit, lagoon or stockpile". Storage capital is therefore free, so the persona's "store without overflow" decision has no build-cost tradeoff - only the overflow fine. Fix: price by kind/capacity and post to a capital/structures account, or correct the doc to "adds a bounded record".

**Two parallel manure accumulators (F10, advisory).** Storage fill is generated from live per-head baselines each Night (`dailyManureKg`, `:217-225`), while `apply_manure` debits a separate cumulative `herd.manureKg` pool (`src/farmbench/tools/registry/manure.ts:201-208,579-583`). They track the same production stream but are not reconciled, so long-run fill and the application-eligible pool can drift. In probes the herd died without feed/water and `dailyGenerationKg` fell from 401 to 0 while storage level froze - a feed-management issue outside this audit's scope, but one that makes a large-herd storage strategy unviable without feeding. Fix: derive both from one ledger, or document the seam as provisional.

**Large adult-herd crash (F2).** Buying 3,000 adult layers with a custom housing then ending the day throws `TypeError: genetics record H-001-P0-1-2601 is invalid` at `invariants-advanced-systems.ts:870` via `runScheduler` (`scheduler/index.ts:681`) -> `runTick`. Buying the same herd without `adult: true` did not crash. This blocks the "large-herd" persona from establishing the herd that feeds storage. Fix: validate/normalize the genetics records seeded by the adult-purchase path against `assertGeneticsRecord` before committing state (ensure non-empty `status`, valid `epds`/`inbreedingCoefficient`, valid dates and unique ids), or bound record count for large herds.

## Exact fixes

1. F3: in `registerManureFacility`, compute a price per kind/capacity and call the existing `pay()` helper (`:120-167`) with a capital account; return the real `costCents`.
2. F2: harden the adult-herd genetics seeding in the buy-livestock path and add a regression test for a 3,000-head adult layer purchase.
3. F10: unify storage generation and `herd.manureKg` drawdown onto one source of truth, or clearly label the seam provisional in status output.
