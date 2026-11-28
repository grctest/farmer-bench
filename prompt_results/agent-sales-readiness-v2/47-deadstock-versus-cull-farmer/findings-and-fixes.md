# Findings and fixes — deadstock-versus-cull farmer

**Evidence legend.** `[SV]` source-verified. `[RP]` runtime-probed fixed-seed dispatcher (`seed:'1'`). `[CA]` committed reference artifact. No live provider invoked.

## F-01 — MEDIUM (open): observation disposal hint names the wrong tool
`[SV]` `observe-views.ts:911` publishes `enablingTool:'manage_livestock'`, while disposal is `husbandry_task task:'dispose'` (`tools/registry/animal-care.ts:301,584`). An agent following the hint cannot complete the disposal duty.
**Fix:** change the hint to `husbandry_task task:dispose` and include the method options.

## F-02 — MEDIUM (open): scoped dead ids silently ignored on herd-level state
`[RP][SV]` Seed-1 `manage_livestock action=sell animalIds=['DEAD-1']` returned `OK` (114c) with no rejection. `registry-livestock.ts:2256-2267` validates ids only when `herd.individuals` is non-empty; the opening layer herd has no individual table.
**Fix:** reject unknown ids unconditionally and fall back to death-movement evidence when individuals are absent.

## F-03 — LOW (open): compounding is opt-in / realism-only
`[SV]` `advanceDisposalCompounding` (`livestock-husbandry.ts:1490-1500`) returns unchanged state unless `realism_v1` or `enableDisposalCompounding`; standard runs only get the flat `DISPOSAL_LATE` fine.
**Fix:** disclose the gate in the disposal observation, or apply a bounded flat compounding charge in standard runs.

## Now fixed (not counted as open)
- `deadStockDeadlineHours` / `deadStockCompliance` have live callers (`livestock-husbandry.ts:1380,1415,1448-1449`); stale advisory finding resolved.
- `DEADSTOCK_NOT_SALEABLE` is a registered tool code (`tool-codes.ts:210,695`), so rejection is explicit rather than a generic `VALIDATION_ERROR`.
- Both sale outlets call the authoritative gate before quoting; deadstock yields no phantom revenue.
- `husbandry_task dispose` posts real renderer/compost cost and a late fine (seed-1 probe: 5,000c).

## Runtime status
F-01/F-03 `[SV]`; F-02 `[RP]` executed with local Bun 1.4.5 on `seed:'1'`. `[CA]` lens delta is a proxy transform (stage 8).
