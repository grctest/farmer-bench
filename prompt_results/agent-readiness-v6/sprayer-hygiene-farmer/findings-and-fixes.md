# Findings and fixes — sprayer-hygiene farmer

Severity-ranked findings re-derived from current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e`. Each fix names the owning symbol and carries a proposed positive and negative regression.

**Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days (1460 ticks). All evidence **source-verified**; regressions are proposed, not executed.

| ID | Severity | Stage | Grounded finding | Exact current source path / symbol | Status |
|---|---|---|---|---|---|
| H-36-1 | High | 5 | Invented apiary gives 30-day bloom coverage | `sprayer-hygiene.ts#notifyPollinators:521`, `#pollinatorNoticeActive:591`; `registry/sprayer-hygiene.ts:115-145` | STILL OPEN |
| H-36-2 | High | 2,5 | Free/unlinked stored pesticide | `sprayer-hygiene.ts#inventoryPesticide:554`, `#storageEfficacyFactor:627` | STILL OPEN |
| M-36-3 | Medium | 3,6 | Per-machine contamination never written or consumed | `crop-operations.ts:717-722,989-994`; `sprayer-hygiene.ts#recordContamination:246` | STILL OPEN |
| M-36-1 | Medium | 2 | `registerSprayer` accepts any non-empty machine id | `sprayer-hygiene.ts#registerSprayer:174-199` | STILL OPEN |
| L-36-8 | Low | 1,5 | `residueTestFromLot` definition-only | `sprayer-hygiene.ts#residueTestFromLot:314` | STILL OPEN |
| L-36-9 | Low | 4 | `legal` absent from closed schema; detection-risk rinsate unreachable | `registry/sprayer-hygiene.ts:84-113`; `input-schema-fallbacks.ts` (0 hits) | NEW |
| L-36-5 | Low → fixed | 2,5 | `verb`/`siteId` alias gap | `input-schema-fallbacks.ts:451,768` | FIXED |
| L-36-7 | Low → fixed | 6 | `product`/`rate`/`rateLPerAc` alias gap | `input-schema-fallbacks.ts:741,772,787,883` | FIXED |

## H-36-1 — Invented apiary notice coverage (High, STILL OPEN)

**Evidence class:** source-verified. `notifyPollinators` (`engine/sprayer-hygiene.ts:521-551`) checks only `state.fields` and the notice cap before storing any `apiaryId` verbatim (`:539`). `pollinatorNoticeActive` (`:591-607`) keys only on `fieldId` and the 30-day window, never reading `apiaryId`; bloom-spray debit at `crop-operations.ts:728-730` and bee-side gates (`bees.ts:997,1503`) therefore treat any notice as coverage. The handler's `stringArgAny(input,'apiaryId','apiary_id','siteId')` (`registry/sprayer-hygiene.ts:117-122`) admits an invented identity through `siteId`, which is in the shared vocabulary (`input-schema-fallbacks.ts:768`) even though `apiaryId` is not.

**Fix:** Validate `apiaryId` against `state.apiary`/accepted apiary contracts in `notifyPollinators`; include `apiaryId` in the coverage key of `pollinatorNoticeActive`.

**Positive regression:** A real apiary notice covers the field and bloom spray keeps full efficacy. **Negative regression:** An invented apiary id is rejected and cannot cover the spray.

## H-36-2 — Free/unlinked stored pesticide (High, STILL OPEN)

**Evidence class:** source-verified. `inventoryPesticide` (`:554-588`) validates only product mode and positive quantity, then writes `costCents:0` with caller shelf life (capped at 365 via `Math.min`). `storageEfficacyFactor` (`:627-641`) finds only the first matching product and ignores quantity. No caller in `registry-work-orders.ts` or `crop-operations.ts` reads `sprayerHygiene.storage`, so stored litres are never consumed; `shelfLifeDays` is absent from the closed schema, so the 365-day default always applies through the public tool.

**Fix:** Price storage fills through `pay()`; aggregate efficacy over in-date stock weighted by positive quantity; make `createSprayWorkOrder` draw from stored stock.

**Positive regression:** Fresh stock restores 1.0 efficacy and litres fall after a booked spray. **Negative regression:** A 1 L expired lot cannot penalise a fresh 200 L tank; free stock cannot be minted.

## M-36-3 — Per-machine contamination never written/consumed (Medium, STILL OPEN)

**Evidence class:** source-verified. `applySprayWorkOrder` calls `recordContamination` with `(settled, order.fieldId, completedClock, seed)` and no `machineId` (`crop-operations.ts:989-994`), and calls `sprayEfficacyMultiplier` without `machineId` (`:717-722`; also `agronomy-spray-efficacy.ts:23`). `recordContamination` (`:246-260`) keys its debit on `machineId ?? 'unassigned'`, so `contaminationByMachine` is never written by live paths and `cleanSprayer`'s strongest-other-machine recompute (`:370-387`) cannot clear a field debit. Residue is now written with a resolved machine id (`:1002-1007`), but contamination is not.

**Fix:** Resolve `bookedMachineId ?? order.machineId` before the contamination/efficacy calls and pass it into both; keep the strongest-other-machine recompute.

**Positive regression:** After a cleanout the machine's field debit returns to 0. **Negative regression:** Another machine's contamination on the same field survives one machine's cleanout.

## M-36-1 — Unvalidated sprayer registration (Medium, STILL OPEN)

**Evidence class:** source-verified. `registerSprayer` (`:174-199`) rejects only an empty id; any non-empty string is accepted without checking `state.machinery`. Unregistered machines intentionally skip `changeoverReason`, so a fabricated id can bypass hygiene checks. `machineId` is in the shared vocabulary (`input-schema-fallbacks.ts:725`), so the path is caller-reachable.

**Fix:** Require a delivered/identifiable machine id; emit `UNKNOWN_MACHINE` with an enabling tool.

**Positive regression:** A real machine id registers and joins changeover checks. **Negative regression:** An invented id is rejected and cannot skip a changeover.

## L-36-8 — Dead residue-preview helper (Low, STILL OPEN)

**Evidence class:** source-verified. `residueTestFromLot` exists only at `sprayer-hygiene.ts:314`; the live residue read is `food-safety.ts#residueTestOutcome`.

**Fix:** Wire it into a lot-level residue read or remove it from the public surface. **Positive regression:** A lot preview and sale gate use one helper and agree. **Negative regression:** Removal changes no production behaviour.

## L-36-9 — Detection-risk rinsate path unreachable (Low, NEW)

**Evidence class:** source-verified. The `rinsate` handler computes `const legal = input['legal'] !== false` (`registry/sprayer-hygiene.ts:86`); `legal` occurs zero times in `input-schema-fallbacks.ts` and `registry.ts`, so the generated closed `validationInputSchema` (`registry.ts:594-631`, `tool-validation.ts:59-68`, `dispatcher.ts:1291`) rejects `legal:false`. Only the default legal paid path is reachable through the public tool; the seeded detection/fine branch is not.

**Fix:** Add `legal: { type:'boolean' }` to a declared `schemaWithExtraArgs('manage_sprayer','field_work',{legal:...})` or to `COMMON_TOOL_ARG_KEYS`.

**Positive regression:** `manage_sprayer action=rinsate legal:false` posts the published fine deterministically. **Negative regression:** `legal:true` posts only the legal disposal cost and no fine.

## L-36-5 / L-36-7 — Schema aliases (FIXED)

**Evidence class:** source-verified. `fallbackArgKeysFor` (`input-schema-fallbacks.ts:909-928`) merges `COMMON_TOOL_ARG_KEYS`, which contains `verb` (`:451`), `siteId` (`:768`), `product` (`:741,772`) and `rate` (`:787`); `SPRAY_HANDLER_ARG_KEYS.spray_field` adds `rateLPerAc` (`:883`), and `REQUIRED_TOOL_ARGS.spray_field` (`registry.ts:281-285`) covers the camel/snake required alternatives. Both prior gaps are closed.

**Fix (residual):** none required. **Positive regression:** The exported `manage_sprayer`/`spray_field` schemas admit every handler alias. **Negative regression:** An unknown key still fails `validateToolArgs` with a structured issue.
