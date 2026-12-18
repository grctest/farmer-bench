# Verification — colostrum-and-neonatal farmer

## What was verified, and how

This is a **source-only** re-audit. Every current finding and every resolution check below was derived by reading `src/farmbench` symbols named in the prompt and cross-checking callers. Design-doc statements are labelled `committed-artifact`. No test command, no full check chain, no live model provider and no fixed-seed public-dispatcher probe were run. **Runtime behavior was not re-probed.** No committed artifact is treated as proof that today's source behaves identically.

Evidence classes used: `source-verified` (current source read), `committed-artifact` (checked-in design doc), `historical` (prior-audit lead), `runtime-probed` (**none** in this audit).

### Seed / ruleset / opening scenario / detail / horizon

- No run or artifact was executed, so there is no seed-1 result, no opening-scenario transcript and no runtime NAV to report.
- Doc-derived context only: `lat.md/livestock.md#Detail levels` (`committed-artifact`) states `rulesetId: realism_v1` and detail `individual` through `resolveRunConfig`/`resolveLivestockDetail`; `lat.md/simulation.md#Absolute day and horizons` (`committed-artifact`) fixes 365 days / 1,460 ticks per crop year and a 10-round interactive phase budget. The persona's suggested seed `1` is recorded but was not exercised.
- Distinction preserved: `standard` herd detail vs `realism_v1` cohort/individual detail is a doc-level distinction here; the audit did not verify which was active at runtime.

## Verification of prior-audit items

| Item | Prior status | Current source check | Current verdict | Evidence class |
|---|---|---|---|---|
| CN-A | Resolved | `COLOSTRUM_WINDOW_DAYS=2`, `colostrumStatus` window arithmetic, `resetColostrumForYear` all live; `recordHerdBirth` calls the reset | Resolved — not re-reported | source-verified |
| CN-B | Resolved | `mineralStatus` state-derived (`livestock-nutrition.ts#mineralStatus`) and published by `foundation.ts#herdStatus` line 469 | Resolved — not re-reported | source-verified |
| CN-C | Resolved | `assessCopperRisk` and `COPPER_TOXICITY_WITHDRAWAL_DAYS=28` live in engine, read tools, alerts, gate | Resolved — not re-reported | source-verified |
| CN-E | Resolved | `damSideDystociaRisk` published in `get_herd_status` (line 409) and used by Night `dystociaAtCalving` | Resolved — not re-reported | source-verified |
| CN-F | Resolved | `weanedHead`, `weanedCalfProductId`, `weanedHerdNavCents` published in `livestock-sale-gate.ts` lines 487–493 | Resolved — not re-reported | source-verified |
| CN-D | Still open | `giveColostrum` (lines 465–533) and `colostrumFollowup` (lines 939–993) mutate only colostrum state; no `postLedgerEntry`, no inventory consumption, no cash update; no catalog replacer product exists | **Confirmed still open** at current symbol owner | source-verified |

## Dispatcher and registry parity checks performed (static)

- `give_colostrum` has exactly one registry entry: `registry/foundation.ts#PLACEHOLDER_TOOLS` order 132, mapped by `foundationToolEntries` to phase `'*'`, provider-visible (no `placeholder:true`), handler delegates to `manageLivestock(..., action:'colostrum')` at lines 1141–1143. No shadow or duplicate registration found (`grep` over `src/farmbench/tools`).
- `manage_livestock` has exactly one registry entry in `livestock.ts#livestockToolEntries` order 81, phase `M/A/E`, `available: livestock.length>0`, `prerequisite:'livestock'`. Mutation phase lock is enforced by `dispatcher.ts#invokeToolCore` lines 1242–1262 (night rejects non-read-only tools) despite the standalone tool's `*` phase — no mutation-at-night escape found.
- `TOOL_REGISTRY` assembly (`registry.ts` lines 844–899) wraps dry-run domains and builds per-tool `inputSchema`/`validationInputSchema`; `exportToolSchemas` (lines 1157–1217) uses the same `providerVisibleTools` admission authority. `availableToolsForState` (lines 1054–1088) filters phase, `available`, `prerequisite`, external labor and `LIVESTOCK_ONLY_TOOLS`.
- `normalizeToolArgKeys` (`registry-types.ts` lines 354–399) mirrors snake→camel id aliases and bare `quantity`→`quantityKg`/`quantityL` before handlers. `validateToolArgs` (`tool-validation.ts` lines 252–327) applies the dispatch schema and `unsupportedToolArgs` policy.
- Dispatcher idempotency is content-addressed on name/args/phase/day/year plus optional `callId` (`dispatcher.ts#idempotencyKey`, lines 921–940); it does not make handler-level retries safe, which is why CN-G is reported.
- Schema parity gap recorded as CN-J: `manage_livestock` provider schema omits colostrum-specific args although dispatch accepts them; the standalone `give_colostrum` entry declares them.

## Engine and settlement checks performed (static)

- `colostrumMortalityInputs` → `livestock-tick-helpers.ts#settleMortality` line 461 → integer `mortalityHeadLost` and `mortalityDebt`: real mortality caller confirmed (`source-verified`).
- `applyMineralTick` and `applyNightlyCopperDose` are called from `livestock-tick.ts` lines 321 and 1948 respectively: Night systems run (`source-verified`).
- `assist_birth` posts a fee and records exactly one birth/death movement; Night `dystociaAtCalving` uses the same risk inputs and records one movement (`source-verified`).
- `livestockSaleGate` (line 648) → `saleGateForHerd` blocks on treatments, and `food-safety.ts#matchingWithdrawalActive` extends withdrawal to matching products; copper treatment stamps therefore block sale (`source-verified`).
- `assertStateInvariants`, `assertLivestock` (colostrum/mineral/copper-stamp bounds), `assertExpansionState` are reachable hubs; no corruption was found in the checked paths (`source-verified`).

## What was NOT verified

- No `bun test`, no check chain, no CI, no scripted driver, no dispatcher probe, no model/provider call.
- No 365-day terminal NAV, no seed-1 profitability, no second-birth-cycle runtime observation, no phase/year-boundary simulation. Statements about durability across a tick/phase/year are structural only.
- No claim that a correct agent can complete the loop at runtime; "reachable" here means the static registration/availability predicates admit the tool with no caller-forged state.

## Overall verification verdict

- **Technical support: Partially functional** — all seven stages are wired through real handlers/engines/Night callers; five findings (1 High, 2 Medium, 2 Low) qualify the result.
- **Economic viability: Not verifiable** — source-only; no runtime probe permitted.
