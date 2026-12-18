# Stage 6 — Rate pressure

**Gate verdict: Partially functional.** Replacement rate/target calculations are live and observable through two public reads, but they do not drive any production or cull decision — they are advisory only (F4, Low). This is explicitly downgraded from the prior "no live caller" finding because current source has real read callers.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `replacementRate` pure function published | source-verified | `engine/livestock-genetics.ts#replacementRate` (line 358) |
| `replacementTargetForHerd` published and returns rate/target/due | source-verified | `engine/livestock-genetics.ts#replacementTargetForHerd` (line 609), rate call line 620, result line 630 |
| Live caller #1 — `get_herd_status` | source-verified | `tools/registry/foundation.ts:470` `replacement: replacementTargetForHerd({...})` |
| Live caller #2 — `get_genetics` | source-verified | `tools/livestock/registry-livestock-depth.ts:955` `replacementTargetForHerd({...})`, published at 988-990 |
| Defaults published per species | source-verified | `DEFAULT_REPLACEMENT_RATES`: beef 0.15, dairy 0.3, sheep 0.2, swine 0.4 (`livestock-genetics.ts`; `lat.md/livestock-systems.md#Genetics and breeding`) |
| No mutation/production caller | source-verified | repository-wide search of `replacementTargetForHerd` → only `foundation.ts`, `registry-livestock-depth.ts`, its own definition; `replacementRate` → internal `livestock-genetics.ts`, `livestock-growth.ts` (different function), local variable at `livestock-cohorts.ts:1577` |
| Advisory projection explicitly labelled | source-verified | `lat.md/livestock-systems.md:17`: `projectHerdStructure` and `replacementRate` are projections with no live caller; `ADVISORY_PROJECTION_BASIS` in `observe.ts` |

## Complete trace

- **Public tools / schema.** `get_herd_status` publishes `replacement` (`replacementRate`, `replacementTargetHead`, `replacementDue`); `get_genetics` accepts optional bounded `cullRate`/`mortalityRate`/`growthRate` (0..1) and publishes the same projection.
- **Registration / availability.** `get_herd_status` (`foundation.ts`, phase `*`, livestock read); `get_genetics` (depth tool, phase `*`, readOnly).
- **Handler / engine mutation.** Both call `replacementTargetForHerd`; **no handler consumes the result to buy, cull, breed or allocate feed**. The `cullClassForHerd` aged-sow floor uses a locally computed `replacementRate` (`livestock-cohorts.ts:1577-1585`) but that is a classification input, not a turnover decision.
- **Scheduler / Night caller.** None for the replacement projection; Night breeding is `advanceHerdGestation` (`livestock-tick.ts:783`), independent of `replacementDue`.
- **Persisted state / invariants.** The projection reads `HerdState.head`, species and optional rates; it writes nothing.
- **Observation / alert.** Published as a plain field on herd/genetics reads with no alert or deadline; `buildObservation` advisory projections carry `settlementInput:false`.
- **Ledger / NAV.** None — advisory only.
- **Exact source symbols.** `livestock-genetics.ts#replacementRate` / `#replacementTargetForHerd`, `foundation.ts:470`, `registry-livestock-depth.ts:955`.

**Gates:** Exposed ✓, Reachable ✓, Executed ✓ (as reads), Effective ✗ as a decision driver (by design, F4), Observable ✓, Settled N/A, Repeatable ✓.

**Open finding:** F4 (Low). **Resolved item:** DC-02 "no live caller" no longer holds — see "Resolved since prior audit" in `findings-and-fixes.md`.
