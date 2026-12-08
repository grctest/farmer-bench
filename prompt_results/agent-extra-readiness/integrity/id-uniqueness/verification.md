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

## Enhancement pass

- **Re-verified against current source**: hub id sweep (`invariants.ts:1253-1340`), `assertUnique` (`:1404-1408`), ledger posting uniqueness (`:1129-1167`); notice id helpers (`ids.ts:134-143`, `:185-203`), `nextSequenceAfter` (`:226-242`); pond allocator (`animal-enterprises.ts:1176-1180`); high-water allocators (`value-added-processing.ts:780`, `apiary-gates.ts:48-73`); `length + 1` minting sites (grep).
- **Corrected**: additional minting sites `compliance.ts:920`, `nutrient-timing.ts:578`, `operations-log.ts:225`; pond fix needs a persisted high-water.
- **Could not re-verify**: no fixed-seed 365-day sell/re-buy pivot, no dispatcher probe, no `bun test`, no provider, no lat CLI. Runtime **not re-probed**.
- **Queries used**: grep `\.length \+ 1|length\+1` over `src/farmbench/engine`; grep `nextPostingSequence`, `export function nextSequence`; reads of `invariants.ts:1115-1174,1248-1347,1400-1410`, `ids.ts:60-270`, `animal-enterprises.ts:1165-1189`, `value-added-processing.ts:770-789`, `apiary-gates.ts:30-79`, `operations-log.ts:210-239`, `ledger.ts:180-239`.
- **Evidence classes**: all enhancement claims source-verified; no new committed-artifact or runtime-probed claims.
