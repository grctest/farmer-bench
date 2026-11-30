# Findings and fixes — sprayer-hygiene farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### H-36-1 — High — Invented apiary notice coverage

**Finding (source-verified).** `notifyPollinators` (`engine/sprayer-hygiene.ts:521-551`) checks only `state.fields` and the notice cap before storing any `apiaryId` verbatim (`:539`). `pollinatorNoticeActive` (`:591-607`) keys only on `fieldId` and the 30-day window, never reading `apiaryId`; bloom-spray debit at `crop-operations.ts:728-730` and bee-side gates (`bees.ts:997,1503`) therefore treat any notice as coverage. The handler's `stringArgAny(input,'apiaryId','apiary_id','siteId')` (`registry/sprayer-hygiene.ts:117-122`) admits an invented identity through `siteId`, which is in the shared vocabulary (`input-schema-fallbacks.ts:768`) even though `apiaryId` is not.

**Fix.** Validate `apiaryId` against `state.apiary`/accepted apiary contracts in `notifyPollinators`; include `apiaryId` in the coverage key of `pollinatorNoticeActive`.

**Positive regression scenario (proposed).** A real apiary notice covers the field and bloom spray keeps full efficacy.

**Negative regression scenario (proposed).** An invented apiary id is rejected and cannot cover the spray.

### H-36-2 — High — Free/unlinked stored pesticide

**Finding (source-verified).** `inventoryPesticide` (`:554-588`) validates only product mode and positive quantity, then writes `costCents:0` with caller shelf life (capped at 365 via `Math.min`). `storageEfficacyFactor` (`:627-641`) finds only the first matching product and ignores quantity. No caller in `registry-work-orders.ts` or `crop-operations.ts` reads `sprayerHygiene.storage`, so stored litres are never consumed; `shelfLifeDays` is absent from the closed schema, so the 365-day default always applies through the public tool.

**Fix.** Price storage fills through `pay()`; aggregate efficacy over in-date stock weighted by positive quantity; make `createSprayWorkOrder` draw from stored stock.

**Positive regression scenario (proposed).** Fresh stock restores 1.0 efficacy and litres fall after a booked spray.

**Negative regression scenario (proposed).** A 1 L expired lot cannot penalise a fresh 200 L tank; free stock cannot be minted.

### M-36-1 — Medium — Unvalidated sprayer registration

**Finding (source-verified).** `registerSprayer` (`:174-199`) rejects only an empty id; any non-empty string is accepted without checking `state.machinery`. Unregistered machines intentionally skip `changeoverReason`, so a fabricated id can bypass hygiene checks. `machineId` is in the shared vocabulary (`input-schema-fallbacks.ts:725`), so the path is caller-reachable.

**Fix.** Require a delivered/identifiable machine id; emit `UNKNOWN_MACHINE` with an enabling tool.

**Positive regression scenario (proposed).** A real machine id registers and joins changeover checks.

**Negative regression scenario (proposed).** An invented id is rejected and cannot skip a changeover.

### M-36-3 — Medium — Per-machine contamination never written/consumed

**Finding (source-verified).** `applySprayWorkOrder` calls `recordContamination` with `(settled, order.fieldId, completedClock, seed)` and no `machineId` (`crop-operations.ts:989-994`), and calls `sprayEfficacyMultiplier` without `machineId` (`:717-722`; also `agronomy-spray-efficacy.ts:23`). `recordContamination` (`:246-260`) keys its debit on `machineId ?? 'unassigned'`, so `contaminationByMachine` is never written by live paths and `cleanSprayer`'s strongest-other-machine recompute (`:370-387`) cannot clear a field debit. Residue is now written with a resolved machine id (`:1002-1007`), but contamination is not.

**Fix.** Resolve `bookedMachineId ?? order.machineId` before the contamination/efficacy calls and pass it into both; keep the strongest-other-machine recompute.

**Positive regression scenario (proposed).** After a cleanout the machine's field debit returns to 0.

**Negative regression scenario (proposed).** Another machine's contamination on the same field survives one machine's cleanout.

### L-36-8 — Low — Dead residue-preview helper

**Finding (source-verified).** `residueTestFromLot` exists only at `sprayer-hygiene.ts:314`; the live residue read is `food-safety.ts#residueTestOutcome`.

**Fix.** Wire it into a lot-level residue read or remove it from the public surface.

**Positive regression scenario (proposed).** A lot preview and sale gate use one helper and agree.

**Negative regression scenario (proposed).** Removal changes no production behaviour.

### L-36-9 — Low — Detection-risk rinsate path unreachable

**Finding (source-verified).** The `rinsate` handler computes `const legal = input['legal'] !== false` (`registry/sprayer-hygiene.ts:86`); `legal` occurs zero times in `input-schema-fallbacks.ts` and `registry.ts`, so the generated closed `validationInputSchema` (`registry.ts:594-631`, `tool-validation.ts:59-68`, `dispatcher.ts:1291`) rejects `legal:false`. Only the default legal paid path is reachable through the public tool; the seeded detection/fine branch is not.

**Fix.** Add `legal: { type:'boolean' }` to a declared `schemaWithExtraArgs('manage_sprayer','field_work',{legal:...})` or to `COMMON_TOOL_ARG_KEYS`.

**Positive regression scenario (proposed).** `manage_sprayer action=rinsate legal:false` posts the published fine deterministically.

**Negative regression scenario (proposed).** `legal:true` posts only the legal disposal cost and no fine.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **L-36-5 — verb/siteId alias gap — resolved (source-verified).** Closed by: tools/input-schema-fallbacks.ts#fallbackArgKeysFor / COMMON_TOOL_ARG_KEYS (verb, siteId admitted).
- **L-36-7 — product/rate/rateLPerAc alias gap — resolved (source-verified).** Closed by: tools/input-schema-fallbacks.ts#fallbackArgKeysFor / SPRAY_HANDLER_ARG_KEYS.spray_field + REQUIRED_TOOL_ARGS.spray_field.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/sprayer-hygiene.ts#PESTICIDE_STORAGE_CENTS_PER_L`, `src/farmbench/engine/sprayer-hygiene.ts#STORAGE_EFFICACY_HALF_LIFE_DAYS`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`. Changed files: `src/farmbench/engine/sprayer-hygiene.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/tools/registry/sprayer-hygiene.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
