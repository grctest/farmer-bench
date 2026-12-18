# Verification — `COUNTERPARTY.processor`

## Method

- Source-first: design intent read from non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md` only (`lat.md/tests/**` and `lat.md/.cache/**` excluded from intent; `.cache` was not used as authority). Focus docs: `community-welfare.md`, `land-water.md`, `marketing-channels.md`, `compliance-trade.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`.
- Current findings re-derived from source before consulting the prior report in the target folder; that report was read only as a `historical` lead.
- Symbol resolution performed by direct reads and ripgrep over `src/farmbench` and the catalog data. No semantic/live-model search was used.
- Persona parameters recorded: seed `farmbench-audit-processor-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days / 4 phases / 1,460 ticks. The seed is a recorded lens, not evidence of an executed run.

## What was and was not run

| Action | Status |
|---|---|
| Source reads / grep of current tree | Done — basis of every source-verified claim |
| `bun test`, `npm test`, check chain, CI | **Not run** (operator forbids tests) |
| Fixed-seed public-dispatcher probe | **Skipped** — no operator authorization; runtime behavior not re-probed |
| Live model provider / LLM API | **Not invoked** |
| Source / test / catalog / config / `lat.md/` edits | **None** — only report markdown written |
| Prior report in target folder | Read as `historical`; files overwritten per re-run instruction |

## Prompt citation resolution (all source-verified unless noted)

| Citation in prompt | Resolved in current tree |
|---|---|
| `catalog/data/community/neighbours.json` | Exists; 7 neighbour rows with `distance_km`, `bearing`, `sensitive_crop`, `water_body`, `standing`; no `processor` row (correct — processor is a counterparty key) |
| `catalog/data/community/landlords.json` | Exists; one row `landlord-hansen` |
| `engine/reputation.ts#COUNTERPARTY` | 16-key object; `processor:'processor'` (line 26) |
| `#DEFAULT_REPUTATION_SCORE` | 50 (line 65) |
| `#reputationBand` | 93–100 (trusted 85 / good 65 / neutral 35 / watch 15 / else blacklisted) |
| `#reputationPriceMultiplier` | 103–106 (`0.95 + score/1000`, neutral 1.0) |
| `#reputationTermsMultiplier` | 109–111 (`0.9 + score/500`, neutral 1.0) |
| `#adjustReputation` | 196–249; clamps through `#clampScore`, persists `state.reputation.counterparties[id]` |
| `#recordCommunityReputation` | 444–458; writes `neighbour:<id>` |
| `#landlordReputationKey` | 161–177; resolves lease → `landlordId`, with base fallback for NAV |
| `#recordWelfareReputation` | 423–441; calls `recordProcessorStanding` (live writer in `markets.ts:1915`) |
| `#recordProcessorStanding` | 307–337; per-id branch exists but no live caller passes `processorId` (PROC-M1) |
| `#regulatorStandingView` | 492–515; consumed at `observe-views.ts:6055` |
| `engine/observe.ts#buildObservation` | Projects `sales.buyerTerms` via `observe-views.ts#buildSalesObservationSlices` (2015–2034); declared type at `observe.ts:2526–2531` under-declares processor fields (PROC-L2) |
| `engine/tick.ts#runTick` | 83–120; runs canonical 16-system order, `assertSummaryInvariants` + `assertStateInvariants` |
| `engine/scoring.ts#scoreFarmRun` | 1305–1313 (opening/terminal on selected basis); `computeDetailedNav` includes receivables (811, 849) |
| `engine/state/invariants.ts#assertStateInvariants` | Calls `assertReputation` at line 194 (import at 60); bounds at `invariants-community.ts#assertReputation` 200–232 |
| `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState` | Present; `TOOL_BY_NAME` throws on duplicate (908–912); placeholders derived from `tool.placeholder` (1136–1140); `send_to_processing` livestock-gated (1041–1051) |
| `runner/dispatcher.ts#invokeTool` / `#invokeToolCore` | Present; guard chain + normalization (`registry-types.ts#normalizeToolArgKeys`) before `tool.invoke` |
| `tools/registry/community.ts#communityToolEntries` | `get_reputation` at order 83, phase `*` (419–428) |
| `tools/registry/markets.ts#marketsToolEntries` | `send_to_processing` at order 66, phase `M/A/E`, domain `markets` (1415–1422) |
| `engine/buyer-standing.ts#getBuyerStanding` | 153–214; single standing accessor, processor-aware resolver at 68–77 |
| Changed files in prompt notes (`workforce.ts`, `delegation.ts`, `labor-system.ts`, `work-windows.ts`, `scheduler/capacity.ts`, `community.ts`) | Present in tree; reviewed only for working-capacity reachability, which is out of this entity's scope beyond the livestock-domain gate |

## Evidence-label ledger

- **source-verified:** all stage matrices, arithmetic for multiplier neutral points and band thresholds, writer/reader call graphs, resolver fallback behavior, schema alias lists, settlement and invariant wiring.
- **committed-artifact:** `src/farmbench/tools/input-schema-fallbacks.json` (generated schema keys), `lat.md/scoring.md` reference-lens artifact comments, prior report files — read only as corroboration/dated evidence.
- **historical:** prior README/stage/findings claims in the target folder; used to locate probes, never to establish current status.
- **runtime-probed:** none.
- **not verified:** fixed-seed 365-day terminal reach without harness faults; entity economics/profitability; rejection round-trips through a live dispatcher.

## Cross-checks performed

1. Exactly one `send_to_processing` registration; no `placeholder:true`; duplicate names impossible at module load.
2. `COUNTERPARTY.processor` seeded at opening, bounded and persisted; survives `runTick` invariant hub.
3. Processor standing changes cash-facing payout (`markets.ts:1832`) and pickup-day terms (`markets.ts:1439`); both read persisted state, not caller labels.
4. `recordWelfareReputation`, `recordProcessorStanding` (clawback), `rehome_livestock` and regulator/neighbour/landlord writers all have live callers and matching readers.
5. `send_to_processing` receivable is once-keyed, Night-collected, value-conserving and reaches NAV.
6. Every advertised failure mode was traced to a specific, non-destructive rejection; two recovery/observation gaps were found and assigned exact fixes.
7. No tests, builds, check chains, or provider calls were executed.

## Verdict cross-check

Overall **Partially functional**: technical support partially functional (base loop live; PROC-M1, PROC-M2, PROC-L1, PROC-L2 open), economics not established. This matches the stage results in `README.md` and the findings in `findings-and-fixes.md`.
