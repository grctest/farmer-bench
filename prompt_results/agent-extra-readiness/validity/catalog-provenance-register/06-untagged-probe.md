# 06 — Untagged probe

## Scope

Inject an untagged price constant and check whether it is blocked from reaching a run or a published run.

## What we injected

A live settlement constant (`PROBE_UNTAGGED_PRICE_CENTS`, symbol `EXCHANGE_FEE_BPS`, unit `cents`) was appended to `CATALOG_CONSTANT_BINDINGS` in-process, without adding any `SOURCE_REGISTER` or `PROVISIONAL_REGISTER` row. This is the route a new engine price/rate constant must take to become visible to the provenance projection.

## Seed-1 result

- Before injection: `counts = { total: 103, sourced: 17, decision: 2, provisional: 84, untagged: 0 }`.
- After injection: `counts.untagged = 1`, and the new row appears with `tag: "untagged"` and `registerEntry: null`.
- `buildCatalogBundle(bundle)` throws: `constant inventory entries have no source or provisional register row: PROBE_UNTAGGED_PRICE_CENTS`.
- `assertCatalogConstantBindings(registeredIds)` throws the same message.
- `catalogProvenanceGate(...)` returns `['1 untagged catalog constants']`.
- `evaluatePublicationGate` with live evidence returns `allowed: false` and `catalogProvenanceProblems: ['1 untagged catalog constants']`.

Evidence: `probes/probe-04-untagged-injection.seed1.out`.

## What works

- Adding a constant to the *inventory* and omitting a register row fails closed at bundle build and at the publication gate. The untagged state is surfaced in `catalogProvenanceRegister` and in the validity response.
- A catalog value edit (market `price_premium_pct`) changes the bundle hash but leaves `counts.untagged` at 0; that is consistent with a catalog row whose provenance tag remains present.

## What is broken or missing

- **Constants outside the manual inventory are invisible.** `CATALOG_CONSTANT_BINDINGS` currently has exactly three entries (`EXCHANGE_FEE_BPS`, `AUCTION_COMMISSION_RATE`, `MALTING_PREMIUM_CENTS_PER_BU`). Nothing scans `src/farmbench/engine/**` for exported numeric settlement constants or catalog rows for untagged price fields. A new price literal added to engine code without a manual inventory entry and without a register row passes every check and never reaches `counts.untagged` (finding F1).
- `assertSourceRegister` by itself accepts an unaccounted row; only `assertSourceRegisterRequired` rejects it. The live load path calls both, so this is an API-ergonomics note, not a reachable bypass.

## Fix

- Build the inventory from source (or add a CI check that enumerates exported numeric settlement constants and fails when one has no register row).
- Extend the validator to scan catalog data for numeric price fields without a provenance tag (or require provenance per numeric field).

## Evidence

- `probes/probe-04-untagged-injection.seed1.ts` / `.out`.
- `probes/probe-02-bundle-and-registers.seed1.out`.
- `probes/probe-03-hash-binding.seed1.out`.
- `src/farmbench/catalog/constant-inventory.ts#CATALOG_CONSTANT_BINDINGS`, `#assertCatalogConstantBindings`.
- `src/farmbench/validity/gates.ts#catalogProvenanceGate`.
