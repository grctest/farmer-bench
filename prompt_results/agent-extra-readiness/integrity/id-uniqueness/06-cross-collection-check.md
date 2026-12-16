# Stage 6 — Cross-collection check

Question: compare all twelve collections plus machine/operator ids for collisions after re-buy.

## What works

- The hub requires uniqueness across the twelve id collections plus bound machine and operator ids (`lat.md/invariants.md#Invariant hub`), and per-domain validators add extended-collection checks (herds, apiary contracts, work orders, posting ids, manure storage records, standing duties, …).
- Ids are namespaced by prefix or by domain-specific string, so cross-collection collisions are rare by construction (a herd cannot be `F-001`).

## What is broken or missing

- The check is a snapshot uniqueness test. It cannot detect that `SCHED-005` today is a different entity from `SCHED-005` last month, or that a persisted once-key or memo references the old one (F1). Cross-time identity is not represented anywhere.

## Evidence

- Source-verified: `invariants.ts`; `ids.ts`.
