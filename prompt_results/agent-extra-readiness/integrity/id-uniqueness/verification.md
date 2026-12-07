# Verification

## What was verified

- The hub's id sweep and its exact collection list:
  `invariants.ts#assertUniqueIds` (`1253-1340`).
- High-water allocators for the core pivots: herd
  (`registry-livestock-sales.ts:2055`), machine (`machinery.ts:291`), apiary
  colony (`apiary-gates.ts:43-70`, guarded by
  `invariants-livestock.ts:407-417`), work order (`work-orders.ts:57-65`,
  guarded by `invariants.ts:1302-1308`).
- High-water use in extended systems: `value-added-processing.ts:780`,
  `transplants.ts:297`, `housing.ts:180,1062`, `farm-security.ts:341`.
- `array.length + 1` minting sites (grep `length \+ 1`).
- Notice dedup: `uniqueNoticeId`/`uniqueId`/`stableNoticeId` and
  `assertNoticeStableIdReemission`.

## What was not verified

- A fixed-seed 365-day sell/re-buy pivot: **not re-probed**.
- Per-domain uniqueness coverage inside every `invariants-*.ts` validator; the
  Medium finding is about the cross-cutting sweep, and is stated as such.
- Economic profitability.

## rg / grep queries used

- `length \+ 1|length\+1|\.length \+ 1`
- `createId\(`
- `highWater|high-water|high water|nextSequenceAfter`
- `uniqueNoticeId|stableNoticeId|nextSequenceNumber|uniquePrefixedId|nextSequenceAfter`
- `machineId: \`|machineId = \`|M-\\$\{|`M-`

## Evidence summary

| Claim | Evidence | Class |
| --- | --- | --- |
| Core 12 + bindings swept | `invariants.ts:1253-1340` | source-verified |
| Herd/machine rebuy uses high-water | `registry-livestock-sales.ts:2055`, `machinery.ts:291` | source-verified |
| Apiary high-water enforced | `apiary-gates.ts`, `invariants-livestock.ts:407-417` | source-verified |
| Extended collections mint from length+1 | grep list | source-verified |
| Extended collections not swept | `assertUniqueIds` | source-verified |
| 365-day pivot runtime | not run | not re-probed |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.
