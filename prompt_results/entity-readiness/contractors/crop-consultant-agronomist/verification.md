# Verification record - `agronomist`

## Scope and method

Audited the `agronomist` specialist end to end: identity, booking, brief gate,
topic scope, budget, reply generation, conflict handling, second opinion,
downstream consumers, observation, standing, settlement, and the separate
`crop_consultant` information source.

Method was source-first:

1. Read the prompt and the design docs bearing on the entity
   (`information-programs.md`, `precision-agronomy.md`, `crop-operations.md`,
   `crops.md`, `weather.md`, `finance.md`, `finance-night.md`,
   `community-welfare.md`, `tools.md`, `tool-domains.md`, `tool-plumbing.md`,
   `nutrient-herd-detail.md`, `simulation.md`, `architecture.md`, plus
   grep-level reads of the rest of `lat.md/` for consultation/agronomy terms).
2. Re-derived reality from current source, starting at the registry
   (`TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`,
   `availableToolsForState`, `findTool`, the dispatcher guard chain) and then
   `requestConsultation` -> `advanceConsultationNight` -> Night composer ->
   observation -> ledger/scoring -> invariants.
3. Searched the whole source tree for every consumer of `suggestion`,
   `secondOpinion`, `agronomist`, `crop_consultant`, `professional_fees` and
   `sprayThresholdBlock`, so no claimed effect rests on a single file.
4. Only then read the prior report in the target folder for context. None of its
   status claims was reused; its two findings are different from this audit's.

No prior agent-readiness, code-quality, sales or environmental audit was used to
establish current status.

## Fixed context reasoned about

| Knob | Value | Basis |
| --- | --- | --- |
| Seed | `agronomist-audit-2026` | Chosen for this audit; no RNG draw was executed |
| Ruleset | `realism_v1` | `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Opening scenario | `buildStartingState(loadCatalogBundle())` | Default opening: 10,000,000c cash, 5,000,000c operating line, no crop stand, two opening zones per field |
| Horizon | 365 days, `yearIndex` 0, 1,460 ticks, four phases/day | `src/farmbench/core/calendar.ts` 15-18; `clock.ts` 4 |
| Calendar | March 1 to end February | `calendar.ts#CROP_YEAR_MONTHS` |

Because no runtime probe was authorized, the seed is not used to claim any
specific draw. Source arithmetic (exact ranges and probabilities) is reported
instead, and every runtime outcome is marked **not re-probed**.

## Evidence classes

- **source-verified** - read in current source, cited by file and symbol.
- **committed-artifact** - tests/docs/reports in the tree. Used only as dated
  evidence of intent or of an earlier state, never as proof of current runtime.
- **runtime-probed** - none in this audit.
- **historical** - prior report/migration context. Not used for status.

## What was NOT done

- No `bun test`, no test file was executed, no check chain
  (`biome`, `tsc`, architecture, parity gates, etc.) was run.
- No live model provider was called.
- No dispatcher, engine, Night tick or fixed-seed run was executed. No
  authorized-probe recording was made.
- No source, test, catalog, configuration or `lat.md/` file was modified. Only
  this target folder was written.

## Committed artifacts read (not executed)

- `tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts`
  (AGRO-001..AGRO-010)
- `tests/consultation-conflict.test.ts`
- `tests/unit/contractfixes-consultation.test.ts`
- `tests/unit/engine/consultation.test.ts`
- `lat.md/information-programs.md`, `lat.md/precision-agronomy.md`,
  `lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/weather.md`,
  `lat.md/finance.md`, `lat.md/community-welfare.md`, `lat.md/tools.md`,
  `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`,
  `lat.md/nutrient-herd-detail.md`, `lat.md/simulation.md`,
  `lat.md/architecture.md`, and the `lat.md/tests/unit.md` descriptions.

These are dated evidence. For example, AGRO-006 asserts object identity between
the alias and canonical consult tools; source reasoning shows the current
registry builds the alias as a copy (AGR-AUD-15). Without running the test I do
not claim it fails - only that the assertion is not supported by current source.

## Source arithmetic used (exact, not measured)

For a long brief (`briefQuality` clamped to 1), agronomist confidence is
`0.86 - 0.12 + (draw - 0.5) * 0.2` = 0.64..0.84. The suggestion bucket is
`floor((draw - 0.12) * 4)` clamped to `[0, 0.999]` over
`[treat, change_plan, investigate, no_action]`; `treat`/`change_plan` are then
rewritten to `seek_second_opinion` for a conflicted crop consult. Hence
`P(seek_second_opinion) = 0.62`, `P(investigate) = 0.25`,
`P(no_action) = 0.13` among confident replies; a 12-character brief
(`briefQuality = 0.66`) caps confidence at 0.5476, so every such reply is
`seek_second_opinion`.

Extension-bulletin second-opinion confidence is
`0.78 - 0.02 + (draw - 0.5) * 0.1` = 0.71..0.81, always >= 0.6, and the source
does not sell its recommendation, so the single-source clearance is always
`cleared: true`.

## Unresolved uncertainties

- Whether the committed AGRO tests currently pass: not run. Source reasoning
  suggests some assertions depend on specific seeded draws that cannot be
  checked by hand; this audit makes no pass/fail claim.
- Exact runtime values of `uniform(...)` for any seed: not computed (no probe).
- Whether a fixed-seed 365-day run reaches terminal state without a harness
  fault: not demonstrated, only argued from the absence of throws in the normal
  agronomist path.
- Whether the `crop_consultant` information source's biased price read is
  profitable: not established; it would need a measured run.

## Reproducing this audit

With dependencies installed, a reviewer could re-run the source reads and,
separately, the project's own tests. This audit itself ran neither. To probe
runtime behaviour, an operator would need to authorize a minimal fixed-seed
public-dispatcher call and record the seed, ruleset, opening scenario and
horizon above.
