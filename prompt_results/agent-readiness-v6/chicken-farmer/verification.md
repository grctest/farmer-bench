# Verification — chicken farmer

**Audit date:** 2026-11-28. **Method:** source-first re-derivation of the operational loop from current `src/farmbench/**` and current non-test `lat.md/*.md`, plus root `README.md` and `CHANGELOG.md`. Prior `agent-readiness*` folders were consulted only after current findings were formed.

## Evidence classes used
- **source-verified** — claim read directly from current source with symbol and line cited.
- **committed-artifact** — dated published artifact (`README.md`, `docs/reference/scripted-year-baseline.json`); evidence of that run only.
- **runtime-probed** — none. No dispatcher probe was executed (no operator authorization).
- **historical** — prior audit text; used only as a lead.

## Recorded evidence settings
Seed 1 (published reference also seeds 2–3), `standard` ruleset, livestock-enabled opening scenario, 365-day horizon. Findings are source-derived and do not depend on a successful seed-1 run.

## What was verified
- `TOOL_REGISTRY` → provider-visible schemas → `availableToolsForState` → `invokeTool` → handler → engine mutation → Night scheduler → observation → ledger/scoring → invariants, for the poultry seam.
- Single `manage_poultry` registration (`tools/registry/poultry.ts#poultryToolEntries`); no shadow/duplicate found.
- Live Night callers: `engine/labor-system.ts` calls `advanceHatcheryNight`, `advanceLayerProgramNight`, and (post-v6) `runNightDomainPasses` calls `advanceSpeciesChoresNight`.
- Horizon arithmetic: `INCUBATION_DAYS` 21 + `PULLET_REARING_DAYS` 126 = 147 days; `BROILER_GROWOUT_DAYS` 63 — both inside 365.
- Sale parity: `engine/livestock-sale-gate.ts#livestockSaleGate`, `engine/livestock-value.ts#removeHeadAndValue`, `engine/market-sale-paths.ts#settledLotPriceCents`.
- Invariants: `engine/state/invariants-livestock.ts#assertPoultryState`, `#assertPredationState`, `engine/state/invariants.ts#assertStateInvariants`.
- All five stale CHK findings re-checked against current source: none resolved.

## What was not run
No `bun test`, no `lat check`/full check chain, no live model, no public-dispatcher seed run. Consequently no finding is labelled runtime-probed and no claim of dispatcher success is made. Source arithmetic can prove the incubator-cap friction and horizon fit; it cannot prove a dispatcher path succeeds.

## Symbol-drift note
`lat.md` docs and this audit cite the current owners of split/moved symbols (`engine/labor-system.ts`, `engine/species-husbandry.ts`, `engine/livestock-value.ts`) rather than older aggregate files. Where a prompt cites an older owner, the current owner is named in the stage evidence matrix.
