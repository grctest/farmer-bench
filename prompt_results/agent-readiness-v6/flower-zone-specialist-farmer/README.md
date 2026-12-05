# 96 — Flower-zone specialist farmer (audit)

- Persona: zoned flower production; per-zone cuts, units, quality, lot IDs; no bushel fallback;
  repeat-cut parity (§3 stages 1–8).
- Recorded (not executed): seed `1` example, single-mode ruleset (`README.md:13` — former
  `realism_v1` is now the only mode; no `--ruleset`), opening zones not run. **Runtime NOT
  re-probed**; claims **source-verified** unless noted.
- Prompt §4 "no flower crop id / stem unit / cut counter" is **stale** — all exist. Prompt-resolved
  ZO-05/ZO-06 re-examined: ZO-06 confirmed; **ZO-05 only partially holds** (alert builder exists,
  but persisted zone cut lots lose zone provenance — ZO-A). Prompt still-open ZO-04 is
  **half-stale**: zone tools are not gated under current single-mode source (verified below);
  `zoneStandPlanterParity` dead-helper half **confirmed**.

## Verdict

- **Overall: Partially functional.**
- Technical support: **Partial** — zone creation/planting/cutting/unit paths are live in source;
  per-zone cut observability after commit is broken (ZO-A) and cross-year lot-id uniqueness is
  conditional (ZO-B).
- Economic viability: **Not verifiable** — no executed zoned run; per-zone labour/revenue
  reconciliation exists only as lot values + shared ledgers (stage 8).

## Stage index

1. [Orientation](01-orientation.md) · 2. [Zone setup](02-zone-setup.md) ·
3. [Per-zone planting](03-per-zone-planting.md) · 4. [Per-zone cut counts](04-per-zone-cut-counts.md) ·
5. [Units and quality per zone](05-units-and-quality-per-zone.md) ·
6. [Lot IDs and no bushel fallback](06-lot-ids-and-no-bushel-fallback.md) ·
7. [Repeat-cut parity](07-repeat-cut-parity.md) ·
8. [Observation, durability, profit](08-observation-durability-and-profit.md)

## Top findings

- ZO-A (High): persisted inventory lots drop `zoneId`/`cutNumber`; fallback ID parser breaks on `-cutN` → `FLOWER_CUT_STATUS` unreachable on the work-order path.
- ZO-B (Medium, conditional): zone lot id has no year/sequence — a carried-over lot collides with next year's cut1 under the duplicate-ID invariant.
- ZO-C (Low): `zoneStandPlanterParity` has no live caller (grep: definition only).
- ZO-D (Low): ZO-04/ruleset wording drift — prompt + `lat.md/invariants.md:45` describe a two-tier gating that current single-mode source does not implement.
