# Verification — guardian dog audit

## Scope and contract observed

- Worked only inside `/workspace/farmer-bench`; deliverables written only to `entity-readiness/animals/guardian-dog/`. No source, test, catalog, config or `lat.md/` file was modified.
- No sibling `entity-readiness/animals/*` folder was touched.
- No `bun test`, no full check chain, no live provider, and no dispatcher probe was run. `lat` CLI was not on PATH; grounding used the provided Lat tools (`lat search` returned no results) and direct file reads instead.

## Design documents read (§1 contract)

Read all non-test `lat.md/*.md` relevant to this entity plus the current map, root `README.md` and `CHANGELOG.md`:
`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `livestock.md`, `livestock-systems.md`, `state-seams.md`, `invariants.md`, `environmental-systems.md`, `spatial-realism.md`, `weather.md`, `scheduler.md`, `machinery-labor.md` (referenced via nav/scheduler), `marketing-channels.md`, `finance.md`, `catalog.md`, `catalog-domains.md`, `catalog-loaders.md`, `tool-domains.md`, `enterprise-economics.md`, `scoring.md`, `nutrient-herd-detail.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded. `plans/` and `deferred/` were not used to establish status.

## Persona frame recorded

Seed 3 for any committed reference value mentioned; `standard` ruleset; 365-day / 1460-tick / four-phase horizon. All engine findings are seed-independent source derivations. No runtime evidence is claimed. Committed artifacts ([A]) were read only as dated context (`README.md`, `CHANGELOG.md`) and cannot prove today's dispatcher behavior.

## Traces executed (source-first)

The required chain was followed end to end and is recorded per stage:

1. `TOOL_REGISTRY` (`tools/registry.ts:380`, name uniqueness `:432`) → `providerVisibleTools` (`:520`) / `exportToolSchemas` (`:586`) → `availableToolsForState` (`:498`) → `validateToolArgs` (`runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`tools/registry-types.ts:276`) → `invokeTool` (`runner/dispatcher.ts:798`, `:825`, `:881`).
2. Handlers: `buyLivestock` (`registry-livestock-sales.ts:1114`), `installPredatorControl`/`predationRisk`/`advancePredationNight` (`predation.ts:365/264/492`), `performSpeciesChore`/`guardianWalkReduction`/`advanceSpeciesChoresNight` (`species-husbandry.ts:169/349/435`), `sellLivestockProduct` (`registry-livestock-sales.ts:258`).
3. Engine mutations and Night callers: `labor-system.ts:600-605`; `advanceHerdForTick` (`livestock-tick.ts:1050-1091`); `updateLivestock` (`livestock.ts:294`).
4. Observation: `observe-views.ts:2139,2151`; `predationRiskView` (`predation.ts:333`); `careStatus`/alerts.
5. Ledger / NAV / invariants: `postLedgerEntry` (`ledger.ts`), `livestockNavValueCents` (`zone-observability.ts:304`), `scoreFarmRun` (`scoring.ts`), `assertStateInvariants` (`state/invariants.ts`), `assertPredationState`/`assertLivestock` (`state/invariants-livestock.ts:180,262`).

Callers of named helpers were searched: `guardianWalkReduction` has exactly two readers (`predation.ts:305,352,357`), `guardianWalkDay` exactly one writer (`species-husbandry.ts:290`); `HERD_HOUSING_CAPS` has three readers with `?? 100`/`?? 0` fallbacks; `heatIntakeFactor` one live caller (`livestock-husbandry.ts:411`). No duplicate tool registrations found (name uniqueness is asserted at construction).

## Gate coverage

All seven gates (Exposed, Reachable, Executed, Effective, Observable+recoverable, Settled+durable, Repeatable+economical) were applied in each stage document's evidence matrix. A helper, constant, field or notice without a live caller was not treated as an implemented loop: notably the catalog `cycle: "working animal"` description, `PREDATOR_CONTROLS.guardian_dog` efficacy (filtered out), and the 40,000¢ vs 60,000¢ dual prices.

## Key source-verified conclusions

- Buying, feeding, walking, health, death, disposal, observation, ledger posting and invariants are real and reachable — technical support is partial, not absent.
- No saleable dog product exists on any outlet; no money-mint path found (stage 8 passes).
- The decisive failure is the predation seam: `predationRisk` evaluates `guardianWalkReduction` on the herd being attacked, and only a dog herd can carry the walk stamp. No caller transfers dog presence to a guarded herd. Protected-enterprise loss figures cannot change with dog count. (GD-01)
- A dead or unhealthy dog still carries deterrence because the reduction ignores `head`/`healthPct`. (GD-03)
- The 4-dog limit is advertised but the cap defaults to 100. (GD-02)
- The 60,000¢ `guardian_dog` control is a paid no-op. (GD-04)
- Manure mass balance conflicts between the tick (0.5 kg/day) and storage seam (25 kg/day). (GD-06)

## What was NOT verified / confidence limits

- **Runtime not re-probed.** No seed-1/seed-3 dispatcher run, no `invokeTool` call, no full-season simulation was executed. No finding here claims a tool call succeeded or failed at runtime.
- The controlled 0-dog vs 1–4-dog comparison in stage 12 is a source-derived prediction, not a measured delta; by source construction the protected-herd delta is identically zero.
- Schema-reachability conclusions (GD-05) distinguish the closed provider-facing `inputSchema` from the non-closed dispatch-only `validationInputSchema`; a caller that bypasses the published schema could still pass extra keys. This was verified by reading the schema builders, not by exercising a provider.
- NAV figures from `docs/reference/scripted-year-baseline.json` (committed artifact) were not used to establish entity economics; they do not contain a dog-vs-no-dog counterfactual.

## Verdict

**Overall: Partially functional. Technical support: partially functional. Economic result: not viable by source derivation (benefit = 0, costs positive), not runtime-probed.** Final authority for every claim is the current `src/` and catalog JSON cited with file:line in the stage documents.
