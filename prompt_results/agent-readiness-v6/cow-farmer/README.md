# Cow farmer (dairy / beef cattle only) — FarmBench agent-readiness v6 audit

## Verdict

- **Overall: Partially functional**
- **Technical support: Partially functional** (dairy collect→cool→sell and beef finish→process paths are source-complete behind parlor/tank gates, but the >6-cow parlor default is dead, herd-level breeding cannot complete a breed→wean cycle inside 365 days, and MMP enforcement is disabled/unreachable)
- **Economic viability: Not verifiable** (no fixed-seed dairy-only or beef-only margin exists; mixed reference driver unprofitable on seeds 1–3)

Runtime behavior was **NOT re-probed** (no shell/tests/providers). Claims are **source-verified**, **committed-artifact**, or **historical** (re-verified). Source arithmetic proves horizon impossibilities only.

## Persona parameters (recorded, not executed)

| Parameter | Value |
|---|---|
| Seed | `7` (fixed; no run executed) |
| Ruleset | single mode `realism_v1`; livestock detail effectively `individual` only — `resolveRunConfig` hardcodes it and ignores `selection.livestockDetail` (COW-V6-06) |
| Opening scenario | shipped standard opening farm (`scenario.ts:766` `configId:'standard'`) incl. opening layer herd H-001 (ignored by this persona except as inherited liability) |
| Horizon | 365 days, one crop year |
| Enterprise | dairy_cow / beef_cow_calf / feedlot only; purchased forage/feed allowed; no crop-for-sale, poultry, apiary (per prompt scope; opening layers pre-exist) |

## Index

| Stage | Document | Gate verdict (source) |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Partial — reads exist; detail selection is dead (COW-V6-06) |
| 2 Acquisition | [02-acquisition.md](02-acquisition.md) | Partial — caps/cash enforced; caller-chosen lactation stage at flat price (COW-V6-05) |
| 3 Reproduction | [03-reproduction.md](03-reproduction.md) | Partial — Night gestation/AI live, but herd-level +1 calf and 283+180 d > horizon (COW-V6-04) |
| 4 Feeding and health | [04-feeding-and-health.md](04-feeding-and-health.md) | Functional in source gates (ration debits backed lots; programme/diagnostics live) |
| 5 Milk/growth | [05-milk-growth.md](05-milk-growth.md) | Partial — Wood curve/tank live; >6-cow parlor default dead, subset workaround mints full pool (COW-V6-03) |
| 6 Manure and compliance | [06-manure-and-compliance.md](06-manure-and-compliance.md) | Partial — storage/application live; MMP 500 AU unreachable + synthetic-N enforcement disabled (COW-V6-02) |
| 7 Sale | [07-sale.md](07-sale.md) | Functional in source gates (unified gate at all outlets; receivable vs cash correct in source) |
| 8 Profit | [08-profit.md](08-profit.md) | Not verifiable — no persona margin (COW-V6-01); beef breed→wean cycle arithmetically >365 d |

- [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Shared plumbing: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `invokeToolCore`/`validateToolArgs` → handler → engine → `runTick` (canonical order, invariants per tick) → `buildObservation` → `postLedgerEntry` → `scoreFarmRun`. Duplicate tool names throw at registry construction; no `placeholder:true` entries exist.
