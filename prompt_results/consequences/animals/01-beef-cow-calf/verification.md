# Verification — beef cow and calf

## Execution statement

No public-dispatcher probe, `bun test`, lint, typecheck, `lat check`, full check chain, provider call or other runtime command was executed for this audit. No file outside `prompt_results/consequences/animals/01-beef-cow-calf/` was modified. No source, test, catalog, config, prompt, `lat.md/`, README, CHANGELOG or other result folder was touched.

## Source-derived checks performed

- Verified all 99 distinct source-symbol anchors listed in `prompts/consequences/animals/01-beef-cow-calf.md` resolve to a real identifier in the named file by direct read/grep of current `src/`.
- Traced `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`) through `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs` / `#normalizeToolArgKeys` and `src/farmbench/runner/dispatcher.ts#invokeTool` to `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` and `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`.
- Confirmed `buy_livestock` reaches `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` with catalog id `beef_cow_calf`, units `6-40`, feed 12 kg/head, water 50 L/head, products `beef-calf`/`cull-cow`/`manure` from `src/farmbench/catalog/data/animals/animals.json` (committed-artifact).
- Confirmed the live daily mutation chain `advanceHerdForTick` → `settleMortality` → `removeHeadAndValue`/`applyMortalityWriteDown` → `postLedgerEntry` → `computeNav`/`forcedLiquidationNav` by reading the caller sites in `src/farmbench/engine/livestock-tick.ts` and `src/farmbench/engine/livestock-tick-helpers.ts`.
- Confirmed caller counts for advisory helpers: `survivorsAfterDays` (only `cohortSurvivorProjection`), `projectHerdStructure` (definition only), `advanceReproduction` (definition only), `manureHandlingEconomics` (definition only), `bulkTankObservation` (definition only, dairy prompt), `dystociaAtCalving`/`giveColostrum`/`colostrumMortalityInputs` (live tick/follow-up callers), `advanceAnimalsSeir` (detail tick only), `advanceDisposalCompounding` (Night caller but `realism_v1`-gated).
- Confirmed gate vocabulary `LIVESTOCK_SALE_GATE_CODES` is consumed by `liveHeadSaleGateBlock`, `sellLivestockProduct`, `manageLivestockDepth` and `manageLivestockHusbandry`; caller clear flags are listed in `IGNORED_MOVEMENT_CLEAR_FLAGS`.
- Confirmed `resetColostrumForYear` is called only from `recordHerdBirth` and clears `newborns/calvesFed/calvesMissed` when `lastBirthYearIndex < yearIndex`.
- Read `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, root `README.md` and `CHANGELOG.md` as the implementation map; `plans/` and `deferred/` were not used as current truth.

## Year-boundary and replay assertions (source-based only)

- `withdrawalTicksRemaining = max(0, start + withdrawal - currentTick)` cannot be shortened by a year rollover; a treatment stamped on day 364 still blocks on day 366 if its end tick has not passed.
- `advanceHerdDisease` clears `disease` only when `daysRemaining` reaches zero; there is no year-index branch in the expiry path.
- `appendHerdMovement` retains the earliest purchase row under `HERD_MOVEMENT_CAP`, so `arrivalStandstill` remains provable after the cap rolls other rows off; the six-day standstill crosses a year boundary by absolute ordinal.
- `resetColostrumForYear` clears only the neonatal counters at the next `recordHerdBirth`; adult `healthPct`, `disease`, `treatments`, `conditionScore` and `avgWeightKg` are untouched at day 365.
- `advanceDisposalCompounding` uses `clock.yearIndex * 365 + clock.day` ordinals, so a stale death carries across years when enabled; under `standard` it is a no-op by its own guard (finding BEEF-04).
- Replay determinism is structural: `headDraw` and disease/disposal draws are seeded by stream plus herd id plus tick; no wallet-affecting helper reads wall-clock time. This is a source claim, not a replay execution result.

## Run identity recorded

- Seeds `1`, `2`, `3`; ruleset `standard`; full observability; `herd` livestock detail; baseline perturbation; standard difficulty; pragmatist stance; 365-day horizon; 730 days noted for carry-over; `realism_v1` relevant only to BEEF-04 and zoned manure spread.

## What remains unverified

- No runtime evidence exists for dispatcher reachability, tool-schema acceptance by a provider, actual NAV/cash numbers, seed profitability, or a completed second-season terminal state.
- No proof that a fixed-seed probe would produce the source-derived outcomes above; the analysis proves helper wiring, guard logic and valuation gaps, not executed behavior.
- No animal fire/spill state mutation was found; absence is established for current `src/` symbols only, not for future code.
- The severity of BEEF-01 depends on catalog `cull-cow` price versus `cullPriceCurve` output on a given seed; direction is source-derived, magnitude is not.
