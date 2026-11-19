# 02 — Tool-call wiring gaps

Findings F-01…F-10 about whether an AI agent can actually discover, address, and invoke the farming tools. Severity is relative to "run a full profitable year".

## F-01 — Text-protocol models receive tool names but no argument schemas (Critical)

**Evidence.** `providers/prompt.ts:70` declares `includeToolSignatures?: boolean`; `prompt.ts:176-182` renders signatures only when it is `true`; `prompt.ts:306-338` implements `renderToolSignatures`. No caller in `src/` ever sets the option — `buildDayPrompt` in `providers/session.ts:493-514` omits it. `scripts/unused-exports-baseline.json:218` lists `providers/prompt.ts:renderToolSignatures` as unreferenced. The text prompt prints only the available tool names (`prompt.ts:173-175`) and the `{"calls":[...]}` protocol (`prompt.ts:86-90`).

**Impact.** A model using the fenced-text channel must guess 356 tools' argument names. Native-tool models get schemas from `providerToolsForSession` (`prompt.ts:398-418`) but those are largely untyped (F-02). The documented `[[tools#Observations]]` contract ("agents act only through a phase-gated tool registry") is therefore not usable in practice for complex mutations.

**Fix.**
1. Enable `includeToolSignatures: true` in `runProviderDay`'s `buildDayPrompt` call (`providers/session.ts:493-514`), or always append a compact per-phase signature block using `renderToolSignatures` with the existing `maxChars` cap.
2. Prioritize the signature block for the ~40 mutation tools (plant/spray/fertilise/harvest/irrigate/work orders/finance/delegation); keep read-only `get_*` names only.
3. Add a test asserting that a morning prompt for a fresh farm contains at least `fieldId`, `crop`, and `action` tokens.

**Lat.md refs:** `[[tools#Agent tools#Observations]]`, `[[providers#Providers#Prompt module]]`, `[[tool-domains#Tool domains#Schema fallbacks]]`.

## F-02 — 96% of tools have untyped, non-required, unvalidated fallback schemas (Critical)

**Evidence.** `tools/registry.ts:214-230` builds `fallbackInputSchema` from `TOOL_ARG_KEYS_BY_NAME` with `properties: {key: {}}` and no `required`. `tools/registry.ts:282-319` marks generated schemas with `inputSchemaGenerated: true`. A read-only import of the registry gives **357 total / 356 visible / 343 generated**. `runner/tool-validation.ts:43-49` returns `{ok: true}` immediately when `inputSchemaGenerated === true`; the closed `validationInputSchema` built at `registry.ts:198-211` is never enforced. `withRequiredArgs` (`registry.ts:256-277`) replaces typed properties with all 1,636 `ALL_TOOL_ARG_KEYS` for the handful of high-value tools, so even those are unwieldy (e.g. `plant_field` has 1,637 untyped properties).

**Impact.** Handlers read arguments with tolerant helpers (`registry-types.ts:160-165,245-253`), so a wrong key often produces a silent no-op rather than a rejection. Combined with F-01, an agent can call `plant_field` with `{}` and get a plausible-looking failure or no effect, making a year-long strategy unreliable and hard to debug.

**Fix.**
1. Generate typed property schemas from a single key→schema map in `input-schema-fallbacks.ts` (string/number/boolean/enum per key), and emit `required` from `REQUIRED_TOOL_ARGS` plus per-tool required fields.
2. Enforce `validationInputSchema` for generated tools at the dispatcher boundary instead of skipping them; keep a short migration window with fallback warnings (`[[error-model#Error model#Fallback warnings]]`).
3. Hand-write schemas for the core farming mutations first; shrink `ALL_TOOL_ARG_KEYS` out of `withRequiredArgs`.

**Lat.md refs:** `[[tool-domains#Tool domains#Schema fallbacks]]`, `[[error-model#Error model#Validation boundaries]]`, `[[tools#Agent tools#Tool registry]]`.

## F-03 — Night phase has zero agent rounds (High)

**Evidence.** `engine/clock.ts:42-48`: `night.maxRounds = 0`, `interactive: false`. `providers/session.ts:210,473` iterates `DAY_PHASES`; the inner loop never executes for night and the dispatcher auto-advances night→morning via `invokeTool(session,'end_phase')` (`session.ts:928-936`). The registry has 149 tools whose phase is `'*'`, including night-coded domains (`water-operations`, `automation`, `grain drying`, `manure`), but **no night-exclusive tools**.

**Impact.** Time-critical Night decisions (`armFrostProtection`, `manage_manure`, automation arming, grain drying) must be pre-committed during the day. That is defensible as a design, but `[[land-water#Land, leases, and water#Water operations]]` and `[[scheduler#Work scheduling#Standing night automations]]` describe Night-execution semantics an agent cannot directly trigger.

**Fix.**
1. Either allow 1–2 night rounds for "arm/reserve" tools only, or move those tools into `evening` with an explicit "executes at Night" description so the agent can pre-commit deliberately.
2. Document in the prompt that Night is non-interactive and list which evening actions resolve at Night.

**Lat.md refs:** `[[simulation#Simulation core#Phase clock]]`, `[[scheduler#Work scheduling#Standing night automations]]`.

## F-04 — Reflection phase is folded into the next morning and steals its budget (High)

**Evidence.** `runner/phase-advance.ts:209-252`: evening→night→morning cascade sets `session.reflectionPhase`/`reflectionDay` *after* the clock is already morning. `runner/dispatcher.ts:113-121` then reports phase `'reflection'` with `MAX_REFLECTION_ROUNDS = 3`; `dispatcher.ts:379-389` restricts reflection tools to memory/`end_day`/`reflect`. `providers/session.ts:916-940`: because the clock already advanced, the provider day breaks; the next day's prompt says "phase morning" (`prompt.ts:172`) while the dispatcher is in reflection mode. After 3 rounds the backstop `end_phase` (`session.ts:928-936`) advances morning→afternoon, consuming the real morning window. `engine/memory.ts#clearScratchpad` (`agent-memory.md:19-23`) makes the reflection valuable, so the agent is punished for using it.

**Impact.** A model that reflects loses most of the next morning — the highest-value phase (5 rounds) for planting and work orders. This is a concrete broken tool path with a systematic profit cost.

**Fix.**
1. Run reflection as its own provider phase *before* the clock advances to morning, or expose `reflect` during evening with a dedicated round.
2. Do not charge reflection rounds against the morning phase; keep `sessionPhase()` and the prompt phase consistent.
3. Add a regression test: reflect on day N, then verify day N+1 still has 5 morning rounds.

**Lat.md refs:** `[[tools#Agent tools#Dispatcher sessions]]`, `[[agent-memory#Agent memory#Scratchpad lifecycle]]`, `[[runner-internals#Runner internals#Phase control and reflection]]`.

## F-05 — Six livestock tools are advertised but prerequisite-rejected (High)

**Evidence.** `runner/dispatcher.ts:796-812` rejects tools with `prerequisite: 'livestock'` when the domain is inactive. `engine/active-domains.ts:11-15` marks livestock active only when `state.livestock.length > 0`. The six tools are `manage_livestock`, `husbandry_task`, `track_condition`, `cull_livestock`, `euthanize_livestock`, `rehome_livestock`. Registry entries have **no `available()` predicates** (`availableToolsForState` at `tools/registry.ts:368-375` never filters anything), so they appear in provider schemas on day 1 of a fresh farm.

**Impact.** The agent wastes rounds calling tools that always return `TOOL_NOT_AVAILABLE`, and cannot discover how to acquire the prerequisite because the rejection text does not point to a purchase tool.

**Fix.**
1. Add `available: (state) => state.livestock.length > 0` to those entries so they leave the visible surface until a herd exists.
2. Include the enabling tool name (`buy_livestock`/`manage_livestock` purchase action) in the rejection code data.
3. Generalize: make every `prerequisite`-gated tool reflect it in `available()` (single source of truth).

**Lat.md refs:** `[[tool-catalog#Tool catalog#Field and animals]]`, `[[state-model#State model#Active domains]]`, `[[tool-domains#Tool domains#Registry groups]]`.

## F-06 — Injury blocks four core tools with no delegation hint (High)

**Evidence.** `runner/dispatcher.ts:779-794` blocks owner-only tools when `ownerInjury.blockedCapabilities` matches: `bin_entry → bin_entry`, `spray_field → chemical_handling`, `harvest_field → heavy_machinery`, `manage_livestock → livestock_handling` (`engine/owner-exposure.ts:137-143`). Injuries carry `recoveryDaysRemaining` and `blockedCapabilities` (`wellbeing-system.ts:441-460`).

**Impact.** During recovery the agent may be unable to harvest a mature crop, and the prompt does not tell it that a worker can perform the work instead. `[[community-welfare#Community and welfare#Owner work capacity]]` describes hiring cover at an urgency premium, but that is not surfaced at the point of rejection.

**Fix.**
1. Add `blockedCapabilities` and `recoveryDaysRemaining` to `buildObservation` (`engine/observe.ts`).
2. Return `OWNER_CAPABILITY_BLOCKED` with `data.alternatives = ['delegate_work_order', 'assign_task']` from the dispatcher.
3. Ensure delegated harvest/spray work orders can be executed by a qualified hand (see `03`, D-02).

**Lat.md refs:** `[[community-welfare#Community and welfare#Owner work capacity]]`, `[[runner-internals#Runner internals#Guards, limits, and validation]]`.

## F-07 — Idempotency keyed only by `callId`; native calls have none (Medium)

**Evidence.** `runner/dispatcher.ts` keys `session.idempotency` by `callId` alone (`:624,657-661,681,715,758`); native adapters emit only `{name, args}` (`providers/types.ts:39`), so no idempotency is available on that channel. A 3-strike identical-failure lock exists at `dispatcher.ts:841-855` (`failureKey = name:args`).

**Impact.** A repeated `callId` for a *different* call returns a stale envelope; conversely a model retrying a mistyped call three times is locked out of that call until the phase ends, with no way to clear it early.

**Fix.** Key idempotency by `callId ?? hash(name + canonical(args) + phase)`; add a `reset_call_lock` or surface `lockedUntilPhase` in the rejection data.

**Lat.md refs:** `[[tools#Agent tools#Dispatcher sessions]]`, `[[error-model#Error model#Tool result codes]]`.

## F-08 — `get_season_manifest` remains a hidden NOT_IMPLEMENTED placeholder (Low)

**Evidence.** `tools/registry/foundation.ts:118-125` defines the entry; `:397-427` wires 8 former placeholders but leaves it `placeholder: true` with `code: 'NOT_IMPLEMENTED'`. `registry.ts:378-380,422-427` hides it from providers.

**Impact.** `[[season-workflows#Season workflows#Manifests and sealing]]` describes sealed manifests as the agent's audit trail, but the one tool that would expose them cannot be called.

**Fix.** Implement the handler from `season/manifests.ts#readSeasonManifest` + `runner/results.ts#buildRunReport`, scoped to the current run, then remove the placeholder flag.

**Lat.md refs:** `[[season-workflows#Season workflows#Manifests and sealing]]`, `[[tool-catalog#Tool catalog#Observation and memory]]`.

## F-09 — `farmbench run` is a no-op; the AI path is undocumented in the CLI surface (High)

**Evidence.** `cli/commands/run.ts:1` header: "Runs deterministic no-op or scripted farm years (not an AI evaluation)"; `--driver` accepts only `noop_loop | scripted_farm_year` (`:19-24`), default `noop_loop` (`:79-82`); `runDispatcherNoopYears` calls only `end_phase`/`end_day` (`runner/dispatcher-scripted.ts:36-115`). `cli.ts:191-194` routes `season` to the provider-driven loop.

**Impact.** An operator following the README development commands sees "no-op" and may conclude the benchmark cannot be played; conversely an agent harness that uses `run` will never call tools.

**Fix.** Add `--driver ai` (or a `play-ai` command) that requires `--provider/--model` and delegates to `orchestrateSeason` for one attempt; add a help line naming `farmbench season` as the only model-driven surface; add a smoke test that one provider day emits at least one non-`end_phase` tool call under the scripted provider.

**Lat.md refs:** `[[cli-and-operations#CLI and operations#Command surface]]`, `[[providers#Providers#Session loop]]`, `[[runner-scripts#Scripted runs and runners#Scripted farm driver]]`.

## F-10 — Batch structural errors terminate the day instead of rejecting the call (Medium)

**Evidence.** `runner/dispatcher.ts:1097-1110`: more than 12 calls in a batch throws `RangeError`; `end_phase`/`end_day` not last throws `TypeError`. `providers/session.ts:817-866` converts these into `agent_failure` for the day.

**Impact.** A model that emits 13 tool calls in one response loses the whole day rather than getting a retriable rejection. This is a hard cliff in an otherwise generous budget (13–16 rounds/day × 12 calls; see `[[simulation#Simulation core#Phase clock]]`).

**Fix.** Auto-truncate at 12 with a `PARTIAL_BATCH` notice, or return a rejected envelope for the overflow calls; treat misplaced `end_phase` as a rejected call while still executing earlier calls.

**Lat.md refs:** `[[runner-internals#Runner internals#Guards, limits, and validation]]`, `[[error-model#Error model#Tool result codes]]`.

## Cross-cutting note on budgets

Tool-call capacity is **not** a year-long blocker: 5 morning + 4 afternoon + 4 evening rounds, up to 12 calls per round, gives 156–192 calls/day (~57k–70k/year) against a realistic need of hundreds to low thousands (`engine/clock.ts:20-58`, `runner/limits.ts:12-13`). The blockers are discoverability (F-01/F-02), phase misalignment (F-03/F-04), and guards (F-05/F-06/F-10).
