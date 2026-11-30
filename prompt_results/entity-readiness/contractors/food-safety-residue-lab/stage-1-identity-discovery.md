# Stage 1: Identity, service ID and discovery

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `tools/registry/food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries:362` registers `run_residue_test` (63.71), `cancel_residue_test` (63.72), `clear_honey_residue` (63.73), each once. |
| Exported schema | Closed schemas admit `lotId`/`sampleId`/`testKind`, with `FORBIDDEN_RESULT_ARGS`/`ignoredResultArgs` (:24-35) blocking caller self-certification. No `residueTestRequired`/`residueTestOutcome` tool exists (L-1). |
| Registration / availability | Spread once into `registry.ts#TOOL_REGISTRY:579`; `#TOOL_BY_NAME:636` throws on duplicates; `#providerVisibleTools:741`, `#availableToolsForState:715` gate visibility/phase. |
| Handler / dispatcher | `runner/dispatcher.ts#invokeTool` → `tool-validation.ts#validateToolArgs` (uses `validationInputSchema ?? inputSchema`) → `normalizeToolArgKeys`; `registry.ts#exportToolSchemas:807` publishes the provider schema. |
| Engine mutation | `food-safety.ts#residueTestRequired:42`, `#residueTestOutcome:132` are engine helpers used by the handlers. |
| Scheduler / Night caller | Withdrawal clocks advance through treatment state and `tick.ts#runTick:80`; residue checks run at sale. |
| Persisted state / invariants | Residue results on inventory lots; `residueFinePosted` under `extendedSystems.marketSalePaths`; checked by `state/invariants.ts#assertStateInvariants:106`. |
| Observation / alert | `w3-read-tools.ts#get_food_safety_status:402` publishes withdrawal, screen, lineage, apiary state and enabling tools. |
| Ledger / NAV settlement | `ledger.ts#postLedgerEntry:141`, `#accountBalanceCents:203`; `scoring.ts#computeNav:757`, `#scoreFarmRun:968`. |
| Exact source symbols | `engine/food-safety.ts#residueTestRequired#residueTestOutcome#herdWithdrawalActive#traceabilityComplete#apiarySaleBlocked`; `tools/registry/food-safety-residue-lab.ts#runResidueTest#cancelResidueTest#clearHoneyResidue`. |

## Stage-specific reality

The three registered tools resolve once; the prompt's helper names are implementation authorities, not exposed tools (L-1). The fee (1,500¢) and fine (30,000¢) are rule-derived constants, discoverable through `get_food_safety_status`.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Engine helpers cited as exposed tools | `food-safety.ts#residueTestRequired:42`, `#residueTestOutcome:132` | source-verified | partial — L-1 |
| Three tools registered once | `food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries:362` | source-verified | full |
| Fee/fine discoverable before commit | `w3-read-tools.ts#get_food_safety_status:402`, `food-safety.ts:112,120` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- **L-1 (Low)** — Prompt cites `residueTestRequired`/`residueTestOutcome` as exposed tools; they are engine helpers.

## Stage verdict

Three registered tools resolve once; the helper-name mismatch is a documentation gap only (L-1).

Legend: **source-verified** = direct read of current `src/`; **committed-artifact** = dated file; **runtime-probed** = none; **historical** = prior pointer. No runtime success claimed.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No High or Critical finding remains open; only Low drift. Post-remediation context: H-1 — `runResidueTest` uses `food-safety.ts#matchingWithdrawalActive` and `#residueTestOutcome`, persisting a fine. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/food-safety.ts#residueTestOutcome`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
