# Verification

**Evidence basis.** chosen seed `farmer-bench-111-second-opinion` (recorded only, **not consumed**);
rulesetId `realism_v1`; opening scenario `standard` (`CANONICAL_OPENING_ID`); horizon 365 days /
1,460 ticks / 4 phases per day. No run state was created and no seed was used.

## Constraints honoured

- **No tests or test commands** were run: no `bun test`, no check chain, no CI gate.
- **No live model provider / LLM API** was invoked.
- **No fixed-seed dispatcher probe** was attempted (operator did not authorise one). **Runtime
  behaviour was not re-probed**; every claim is source-derived or documentation-only.
- **No source, test, catalog, configuration or `lat.md/` file was modified.** All deliverables are
  new markdown files under `prompt_results/agent-readiness-v6/specialist-consultant-second-opinion-farmer/`.
- `plans/` and `deferred/` were not read; `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## What was done

1. **Design-doc pass (first, as required).** Read all non-test Markdown directly under `lat.md/`
   (used `wc -l` to scope the set, then read the implementation-map docs `tool-catalog.md`,
   `tool-plumbing.md`, `tools.md` in full; the focus sections `information-programs.md`
   (Professional consultations, Advice and rumours, Information dating), `compliance-trade.md`
   (Employment compliance and PPE, Specialty contracts), `marketing-channels.md` (Specialty
   contracts, Advice-led spot decisions, Elevator and freight); plus `README.md` and `CHANGELOG.md`.
   Additional architecture/simulation/observation references were consulted from the focused docs.
   These are **committed-artifact / documentation claims**, used to know where to look, never as
   proof of current status.
2. **Source-first tracing.** For each stage: `TOOL_REGISTRY` (`tools/registry.ts:844-905`) →
   `providerVisibleTools`/`exportToolSchemas` (`:968-970, 1157-1172`) →
   `availableToolsForState` (`:1054-1088`) → `validateToolArgs` /
   `normalizeToolArgKeys` (`runner/tool-validation.ts:252-319`; `tools/registry-types.ts:354`) →
   `invokeToolCore` (`runner/dispatcher.ts:1084+`) → handler → engine mutation → Night caller
   (`engine/finance-system.ts:184`) → observation (`engine/observe-views.ts:5061`,
   `consultation.ts#consultationAlerts`) → invariant (`invariants-extra.ts:1565-1648`,
   `invariants.ts:198`) → ledger/NAV (`scoring.ts:1032`).
3. **Caller search.** Grepped every named helper's callers: `contractReviewBlock`,
   `unionRepLabourBlock`, `resolveSecondOpinion`, `consultationIsFresh`, `consultationAlerts`,
   `advanceConsultationNight`, `assertConsultationState`, `REPUTATION_TRUSTED_MIN_SCORE`. A helper
   with no live caller was not counted as an implemented loop.
4. **Static schema inspection (no execution).** Read the hand-written closed `inputSchema` blocks
   for `manage_consultation`, `consult_union_rep` and the alias, and the registry's
   `validationInputSchema = aliasExpandedSchema(inputSchema)` branch (`tools/registry.ts:868-874`).
   No `exportToolSchemas()` was executed; schema claims are source-verified from the declared schema.
5. **Source-derived arithmetic.** The F111-01 bypass was proved algebraically from the published
   `extension_bulletin` row (accuracy 0.78, bias 0.02) and the confidence formula: raw ∈ [0.71,0.81]
   ⇒ `cleared` always true. Per the prompt, this can prove an impossibility/bypass, not runtime
   success of a dispatcher path.

## Evidence classes actually used

| Class | Used? | Where |
| --- | --- | --- |
| source-verified | Yes | every stage doc and every finding |
| committed-artifact | Only for design-doc intent and opening/ruleset constants (`README.md`, `CHANGELOG.md`, `lat.md/*`, `opening-scenarios.ts:23`, `run-manifest.ts:95`) | README evidence basis, stage intros |
| runtime-probed | **No** | — (operator forbade tests and the dispatcher probe) |
| historical | Only the F111 IDs / remediation leads named in the task prompt | *Resolved since prior audit* in `findings-and-fixes.md`; F111-01/F111-04 re-derived from source |

## Remediation spot-check named by the task

| Symbol | What current source does | Verdict |
| --- | --- | --- |
| `src/farmbench/engine/consultation.ts#ConsultDeliverableKind` (`:195-198`) | Closed three-value kind for `ConsultationDeliverable`; written for accountant/finance replies (`:642-693`) and validated by `assertConsultationState` (`:1616-1625`). | Present and live |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` (`:90`) | 85, used by `reputationBand` (`:93-100`); the band feeds `reputationServiceFeeMultiplier`/`reputationTermsMultiplier` used by the vet fee and confidence path in `consultation.ts`. | Present and live |
| `src/farmbench/engine/markets.ts` / `src/farmbench/engine/consultation.ts#contractReviewBlock` | Verdict derived in `consultation.ts:126-135,708-710`; gate consumed by four sale handlers but not `sell_spot`/`settle_elevator`. | Gate sound; coverage gap F111-04 |
| `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` | One canonical action-driven entry plus alias and direct union-rep entry; closed schemas; fee/reply state-derived. | Resolved items confirmed; open item is in the engine resolver, not the registry |

## Per-finding verification method

| Finding | Method | Confidence |
| --- | --- | --- |
| F111-01 | Read both branches of `resolveSecondOpinion`; read `extension_bulletin` row; worked the confidence bounds; read the two downstream consumers of `cleared`; confirmed widened `SECOND_OPINION_TOPICS` | High (source-derived arithmetic + caller reads) |
| F111-04 | Grepped all `contractReviewBlock` references; read both handlers' imports and gate sequences in full; compared with the four covered handlers | High (absence + positive examples) |
| F111-05 | Read `unionRepLabourAdvice`/`unionRepLabourBlock`, `consultEnablingTool`, `resolveSecondOpinion`'s write shape, and the crop/nutritionist consumers for contrast | High |

## Not established

- **Runtime behaviour of any path.** No dispatcher call was made; source can establish a defect or
  a bypass but cannot claim a tool path succeeds at runtime.
- **Persona profitability.** No 365-day attempt was run. The committed reference year is a
  different persona and must not be used as proof; seed 1 or generic reference profitability would
  not prove this narrow strategy anyway.
- **Whether F111-05 is a deliberate product decision.** The design doc says union advice blocks
  "until rebooked", which is consistent with the gate; the finding is the contradictory
  `resolve_second_opinion` hint and the cross-domain inconsistency, not a money defect.
- **Whether the free-bulletin branch was meant as a legitimate free second source.** The task
  prompt defines the stage as two paid replies, so it is graded as a trust-boundary gap; the fix
  section states the source truth without asserting intent.

## How to re-verify without repeating the whole audit

1. Re-read `src/farmbench/engine/consultation.ts#resolveSecondOpinion` and check whether the
   no-`secondId` branch (`:1144-1166`) still constructs `cleared` from `extension_bulletin`.
2. Grep `contractReviewBlock` again; confirm it now appears in
   `tools/registry/markets-tool-sell-spot.ts` and `tools/registry/logistics.ts`.
3. Re-read `unionRepLabourBlock` (`:1293-1318`) and check for a `secondOpinion.cleared`/`reconciled`
   term, and `consultEnablingTool` (`:1186-1199`) for the labour-topic hint.
4. If a dispatcher probe is later authorised, use the recorded seed
   `farmer-bench-111-second-opinion`, the `standard` opening and `realism_v1`, and compare
   NaV/cash/invariants against a control that buys no consultations.
