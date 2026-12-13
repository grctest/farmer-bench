# Verification - aquaculture / fish-pond farmer

## Fixed setup

Seed `1`, ruleset `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. No run executed; runtime **not re-probed**.

## Method

Read the design docs under `lat.md/` (no `tests/`), then re-derived each
claim from current source: registry entries, phases and schemas, then
handler -> engine -> tick/system -> observation -> ledger -> NAV/invariants.
Every claim is labelled source-verified, committed-artifact,
runtime-probed or historical; nothing here is runtime-probed.

## Verified in source

| Check | Result |
| --- | --- |
| Seven pond tools registered once with real phases | `crop-animal-expansion.ts:470-836` |
| Aquaculture system in the standard tick set | `systems.ts:118-127,138-160` |
| Night tool is a read-only preview, no double advance | `crop-animal-expansion.ts:808-836` |
| Pond build needs an owned, unoccupied field; exact-acre rule | `animal-enterprises.ts:1098-1199` |
| Stocking cap 500/acre, 300 c cost, one-time stocking | `animal-enterprises.ts:1202-1281,137` |
| Care/aerate/treat/repair costs and once-per-day stamps | `animal-enterprises.ts:557-760,1449-1528` |
| 120-night grow-out, mortality, water, oxygen, disease | `animal-enterprises.ts:807-1095` |
| Structure wear priced into NAV and repaired by cash | `animal-enterprises.ts:983-1011`; `scoring.ts:483-513` |
| Harvest requires an active order and mints one unique lot | `animal-enterprises.ts:1284-1446` |
| Scheduler completes fish orders without settling the pond (AQ-01) | `scheduler/index.ts:2596-2605` |
| Sale is FIFO by quantity; lotId ignored; per-lot value/grade used (AQ-03) | `animal-enterprises.ts:1553-1627`; `crop-animal-expansion.ts:665-686` |
| C-grade lot blocked with no disposal path (AQ-02) | `animal-enterprises.ts:1538-1551` |
| Restock keeps stale fields (AQ-04) | `animal-enterprises.ts:1246-1262` |
| Harvest completion leaks bindings (AQ-05) | `animal-enterprises.ts:1356-1358` |
| Aquaculture invariants | `state/invariants-extra.ts:206-240` |
| Pond domain activation | `active-domains.ts:31-32,88-95` |
| Provisional price is catalog-bound and labelled | `animal-enterprises.ts:58-107`; `catalog/provisional.ts:829-832` |

## Not verified

- No dispatcher probe; exposure comes from registry declarations.
- No 365-day run, no terminal NAV, no profitability.
- Night growth, mortality, harvest-order race and sale were not executed.
- The economic arithmetic is a hand calculation on provisional anchors.

## Environment limitations

- `lat` CLI is not on `PATH`; `lat_search` returned no results, so docs were
  read directly.
- Batch rules forbid the test suite and check chain, so no test evidence.

## Evidence summary

Strongest: the Night tick is the sole advance, pond state is invariant-validated,
and structure wear reconciles with NAV and repair (direct source reads).
Weakest: runtime behavior, the harvest-order race, and economics.
