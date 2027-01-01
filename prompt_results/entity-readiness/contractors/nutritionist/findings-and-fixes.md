# Findings and fixes

Re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree for
`prompts/plan-prompt/contractors-12-nutritionist.md`.
Evidence class for every finding below: **source-verified**. No runtime probe
was run.

Severity ladder: **Critical** (core-loop blocker, state corruption, harness
crash or money mint) · **High** (advertised capability dead, materially
misleading, economically exploitable, major compliance gap) · **Medium**
(partial mechanic, hidden state or material agent friction) · **Low** (localized
schema/document/helper drift).

| ID | Severity | Status | Finding | Evidence |
|---|---|---|---|---|
| NUTR-01 | High | open | Conflicted nutritionist `treat`/`change_plan` is rewritten to `seek_second_opinion`; a cleared second opinion does not restore an actionable suggestion, so `apply_advice` can never change a ration from a real reply | source-verified |
| NUTR-02 | Medium | open | `applyNutritionistAdvice` writes `minerals.lastSupplemented*` without mineral supply; the next Night adds a `minerals low` flag from zero `inventoryKg` and deficiency flags never clear | source-verified |
| NUTR-03 | Medium | open | `applyNutritionistAdvice` applies to `dairy_cow` first or `livestock[0]`; no herd selector, so multi-herd farms feed the wrong herd | source-verified |
| NUTR-04 | Medium | open | The `COPPER_RISK` gate in `applyNutritionistAdvice` is unreachable: the sheep ration card excludes `mineral-mix` before `assessCopperRisk` runs, and only sheep are copper-sensitive | source-verified |
| NUTR-05 | Medium | open | `advanceConsultationNight` generates the nutrition reply from brief quality and RNG only; accuracy/bias apply to a generic suggestion, not herd FCR/ration/mineral/copper state | source-verified |
| NUTR-06 | Low | open | The published 12,000¢ fee is silently standing-scaled ±5% by `reputationServiceFeeMultiplier` | source-verified |
| NUTR-07 | Low | open | `apply_advice` runs inventory/completeness/hazard/copper gates before checking reply actionability; non-actionable replies can return misleading rejections | source-verified |
| NUTR-08 | Low | open | The 90-day duplicate-brief window blocks re-asking the same brief after second-opinion/stale use | source-verified |
| NUTR-09 | Low | open | Entity-readiness tests are contradictory/stale and forge state to reach `apply_advice` | source-verified |

## Previously reported items re-checked

- **S-02 is resolved:** `cancelConsultation` applies `-1` to
  `COUNTERPARTY.nutritionist`, mirroring the `+1` on booking
  (`src/farmbench/engine/consultation.ts#cancelConsultation`, lines ~1795-1818).
- **S-01 (if the "alias-only schema" caveat) is not reproduced:** a
  provider-visible `request_consultation` alias entry with its own complete
  schema exists in `consultationAliasToolEntries`.
- **S-03 / S-04 (if "no ready-reply alert" / "silent forfeiture") are not
  reproduced:** `consultationAlerts` emits `replyState: 'ready'` advice alerts,
  and pre-arrival cancellation refunds while post-arrival cancellation emits a
  `CONSULTATION_CANCELLED` notice and a `losses` debit.
- **NUT-05 ("copper gate live")** is *partially* true: the call is present at
  ration application, but is unreachable from real ration-card selection
  (see NUTR-04).

---

## NUTR-01 — High — Conflict rewrite makes conflicted nutrition advice unexecutable and leaves a dead-end hint

**Where:**
`src/farmbench/engine/consultation.ts#advanceConsultationNight` (conflict
rewrite), `#applyNutritionistAdvice` (`planChange`), `#resolveSecondOpinion`
(does not restore suggestion), `#consultEnablingTool` (`seek_second_opinion`
branch), `#consultationAlerts`.

**What current source does (source-verified):**
`SPECIALISTS.nutritionist.conflict === true`. In
`advanceConsultationNight` the conflict rule rewrites every confident
`treat`/`change_plan` for `crop` or `nutrition` to `seek_second_opinion`:

```ts
if (
  specialist.conflict &&
  (request.topic === 'crop' || request.topic === 'nutrition') &&
  (suggestion === 'treat' || suggestion === 'change_plan')
) {
  suggestion = 'seek_second_opinion';
}
```

`applyNutritionistAdvice` only mutates when
`confidence >= 0.6 && (record.suggestion === 'change_plan' || 'treat')`
(`planChange`). `resolveSecondOpinion` only writes `secondOpinion`; it never
restores an actionable suggestion.

Consequently, in a real dispatcher sequence:
1. A confident nutrition reply always has `suggestion === 'seek_second_opinion'`
   (when its underlying draw was `treat`/`change_plan`).
2. `apply_advice` returns `SECOND_OPINION_REQUIRED` until the second opinion is
   cleared.
3. After a cleared second opinion, `apply_advice` returns `ok: true` with
   `rationId: null`, `components: []`, `feedValueCents: 0` — no ration change.
4. `consultEnablingTool` still returns
   `manage_consultation action=resolve_second_opinion`, but calling it again
   now returns `PRECONDITION_FAILED` because `secondOpinion.cleared === true`
   is final.

The only way the existing tests exercise a real ration application is
`actionableNutritionReply()` in the entity test, which forges
`suggestion: 'change_plan'` and `secondOpinion.cleared: true` directly into
persisted state.

**Impact:** the nutritionist's advertised `apply_advice` ration/mineral change
is unreachable for a real agent, and the post-clear observation points at a
tool that now refuses. This is the core "advice changes state" loop, so the
specialist is advisory-only in practice.

**Exact fix:**
- Record the pre-conflict suggestion (e.g. an internal
  `suggestionBeforeConflict` field validated by `assertConsultationState`), or
- In `resolveSecondOpinion`, when a conflicted `seek_second_opinion` resolves
  `cleared: true`, rewrite the effective suggestion to the cleared
  recommendation (or add a `clearedActionable`/`advisoryAction` field read by
  `applyNutritionistAdvice` and `consultEnablingTool`), and
- In `consultEnablingTool`, when `request.secondOpinion?.cleared === true`
  and the topic is `nutrition`, route `treat`/`change_plan` to
  `manage_consultation action=apply_advice` rather than
  `resolve_second_opinion`.

**Positive regression:** book a nutritionist consult with the recorded seed,
resolve the reply, call `resolve_second_opinion` until cleared, then
`apply_advice`; assert the herd's `feedLot.rationId` is set and
`feedValueCents > 0`. Expected pass after fix.
**Negative regression:** with a conflicted reply whose second opinion is not
cleared, `apply_advice` still returns `SECOND_OPINION_REQUIRED` and leaves the
herd/inventory unchanged.

---

## NUTR-02 — Medium — Applying ration advice stamps a mineral seam without supply

**Where:** `src/farmbench/engine/consultation.ts#applyNutritionistAdvice`
(mineral write), `src/farmbench/engine/livestock-nutrition.ts#applyMineralTick`,
`src/farmbench/tools/livestock/registry-livestock-followups.ts#supplementMinerals`
(the only writer of `minerals.inventoryKg`).

**What current source does (source-verified):**
`applyNutritionistAdvice` writes:

```ts
minerals: {
  ...(candidate.minerals ?? {}),
  lastSupplementedYearIndex: state.clock.yearIndex,
  lastSupplementedDay: state.clock.day,
}
```

It never adds to `minerals.inventoryKg`. `applyMineralTick` (called each Night
when `herd.minerals !== undefined`) computes:

```ts
const dailyNeedKg = (Math.max(0, input.head) * MINERAL_KG_PER_HEAD_DAY) / 4;
const inventoryKg = Math.max(0, (input.minerals.inventoryKg ?? 0) - dailyNeedKg);
const low = inventoryKg < dailyNeedKg * 2;
```

So after applying advice:
- deficiency flags never clear (only `supplementMinerals` supplies
  `inventoryKg`), and
- a herd that had no mineral seam before the advice gains one with
  `inventoryKg: 0`, so the next Night adds a `minerals low` flag even though
  the ration included a mineral lot (or, for layers/feedlot, had no mineral at
  all).

**Impact:** mineral balancing from nutritionist advice does not reach the
mineral cover/flag subsystem, and the advice can create a spurious deficiency
flag.

**Exact fix:** In `applyNutritionistAdvice`, when a mineral lot (`mineral-mix`
or `sheep-mineral`) is actually drawn, add its kg to `minerals.inventoryKg`
(and set `lastProductId`), mirroring `supplementMinerals`; do not write a
`minerals` seam at all when no mineral lot is selected.

**Positive regression:** apply advice on a dairy herd with a deficiency flag
and a drawn `mineral-mix`; assert `minerals.inventoryKg` increased and the next
Night's `applyMineralTick` can clear the flag.
**Negative regression:** apply advice on a layer herd (no mineral in the
ration); assert no `minerals` seam is created and no `minerals low` flag
appears after the next tick.

---

## NUTR-03 — Medium — `apply_advice` picks an arbitrary herd

**Where:** `src/farmbench/engine/consultation.ts#applyNutritionistAdvice`
(`const herd = state.livestock.find(...dairy_cow) ?? state.livestock[0]`).

**What current source does (source-verified):** the tool reads only
`consultationId`; the target herd is the first `dairy_cow` in `state.livestock`
or else the first herd of any species. No `herdId` is accepted or persisted on
the request.

**Impact:** on a multi-species or multi-herd farm the paid advice is applied to
an arbitrary herd (not the one the brief described), and a sheep/flock ration
can be applied to a dairy cow (or vice versa) because the first herd is chosen
by array position.

**Exact fix:** persist the target `herdId` on `ConsultationRecord` at booking
(optional, validated against `state.livestock`), accept an optional `herdId` in
the `apply_advice` schema/conditional required args, and reject an unknown or
missing target with a structured `VALIDATION_ERROR` naming
`manage_consultation action=status`.

**Positive regression:** two herds with a sheep first and a dairy cow second;
apply advice with `herdId` = dairy cow and assert only that herd's feedLot
changes.
**Negative regression:** `apply_advice` with an unknown `herdId` returns
`VALIDATION_ERROR` and leaves both herds unchanged.

---

## NUTR-04 — Medium — The `COPPER_RISK` gate is unreachable in `apply_advice`

**Where:** `src/farmbench/engine/consultation.ts#applyNutritionistAdvice`
(required-component selection + `assessCopperRisk` block),
`src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS.sheep`
(`forbidden: ['mineral-mix']`),
`src/farmbench/engine/livestock-nutrition.ts#copperSpeciesTolerance`.

**What current source does (source-verified):** the copper assessment only
poisons for a copper-sensitive species (sheep) fed `mineral-mix`. But the
selection loop builds `onRationCard` from `required + substitutes` and skips
`forbidden` (`mineral-mix` for sheep), so a sheep never selects `mineral-mix`.
For every other species `copperSpeciesTolerance` returns `sensitive: false`.
The `COPPER_RISK` return branch therefore cannot fire from real state; the
`assessCopperRisk` call is dead defensive code. (The separate
`assess_copper_risk` read tool uses `assessCopperPoisoning` and omits the
`band`/`recommendedProductId` fields.)

**Impact:** the advertised copper-safety gate is not consequential on the
nutritionist path; a future change to the sheep ration card or to
`copperSpeciesTolerance` could bypass it silently.

**Exact fix:** add a direct unit-level positive path that can produce the
condition (e.g. allow an explicitly named `mineral-mix` component when the
brief/caller requests it, still gated by `assessCopperRisk`), or surface the
`recommendedProductId` through the `assess_copper_risk` tool and document that
the apply path relies on the ration card's forbidden list. Add a regression
that exercises the `COPPER_RISK` branch through a real `apply_advice` input.

**Positive regression:** sheep herd + `mineral-mix` as the proposed component
returns `COPPER_RISK` with `enablingTool: 'assess_copper_risk'` and leaves
state unchanged.
**Negative regression:** sheep herd + `sheep-mineral` applies without a copper
rejection.

---

## NUTR-05 — Medium — The nutrition reply is state-blind

**Where:** `src/farmbench/engine/consultation.ts#advanceConsultationNight`.

**What current source does (source-verified):** the nutrition branch reads only
`request.briefQuality`, `SPECIALISTS.nutritionist.accuracy/bias` and the
`consult.reliability` draw. It never reads the target herd's FCR, ration,
mineral state or copper risk. The suggestion and confidence are generic; the
0.82/0.10 model is not applied to nutritional substance.

**Impact:** an agent with a poor FCR or mineral imbalance gets advice that is
independent of those facts, contrary to the persona and to the section-12
substance requirement.

**Exact fix:** compute a state-derived `advisoryBasis` for the nutrition branch
(e.g. `evaluateRation` completeness, `mineralStatus`, `assessCopperRisk`) so the
confidence/suggestion and the published `data` reference the actual herd
condition without exposing hidden truth beyond the bounded suggestion, and
record that basis on the record.

**Positive regression:** two identical consults over a complete vs incomplete
dairy ration return confidence/suggestion derived from the ration state.
**Negative regression:** with no livestock the request is rejected before
charging (existing `VALIDATION_ERROR`).

---

## NUTR-06 — Low — Published fee is reputation-scaled without disclosure

**Where:** `src/farmbench/engine/consultation.ts#requestConsultation` (fee
multiplier), `SPECIALISTS.nutritionist`, `manage_consultation` description.

**What current source does (source-verified):** the fee is
`Math.max(1, Math.round(12000 * reputationServiceFeeMultiplier(score)))`, so at
score 100 it is 11,400¢ and at score 0 it is 12,600¢. The `SPECIALISTS` table
and the tool description publish a flat 12,000¢ and do not state the ±5%. The
`status` readout exposes `nutritionistStanding` (score/band/price/terms), so the
multiplier is discoverable there.

**Exact fix:** document the standing price band in the `manage_consultation`
description and `lat.md/information-programs.md#Professional consultations`, or
publish an explicit `feeCents` in the status readout per specialist.
**Positive regression:** status returns the effective fee for the current
standing.
**Negative regression:** at neutral standing the fee equals exactly 12,000¢.

---

## NUTR-07 — Low — Non-actionable replies can return misleading rejections

**Where:** `src/farmbench/engine/consultation.ts#applyNutritionistAdvice`.

**What current source does (source-verified):** the inventory/completeness/
hazard/copper checks run before the `if (!planChange)` early return. Calling
`apply_advice` on an `investigate` or `no_action` reply can therefore return
`INSUFFICIENT_INVENTORY` or `PRECONDITION_FAILED` instead of a no-op OK with
`enablingTool`.

**Exact fix:** move the `!planChange` check (and second-opinion gate for
non-actionable replies) ahead of the inventory and hazard checks, returning the
no-op result with `enablingTool`.
**Positive regression:** `apply_advice` on a resolved `no_action` reply returns
OK with `enablingTool: 'none'` and no mutation regardless of inventory.
**Negative regression:** `apply_advice` on a `change_plan` reply still requires
a cleared second opinion and feed inventory.

---

## NUTR-08 — Low — 90-day duplicate-brief window blocks legitimate re-asks

**Where:** `src/farmbench/engine/consultation.ts#requestConsultation`
(`DUPLICATE_BRIEF_WINDOW_DAYS = 90`).

**What current source does (source-verified):** an identical specialist/topic/
brief within 90 days returns `DUPLICATE_CONSULT`, even after the prior reply
was consumed, expired, or advised `seek_second_opinion`.

**Exact fix:** narrow the duplicate window to unresolved requests, or exclude
records whose reply is stale/consumed, or allow a fresh requestKey to override
the brief-duplicate check.
**Positive regression:** re-booking the same brief after a resolved stale reply
succeeds (or returns a structured rebook path).
**Negative regression:** replaying the identical unresolved brief still returns
`DUPLICATE_CONSULT`.

---

## NUTR-09 — Low — Entity-readiness test drift and forged-state shortcuts

**Where:** `tests/unit/entity-readiness/contractors-nutritionist.test.ts`
(`NUT-002 positive`, `NUT-H3`, `NUT-001 negative`, `actionableNutritionReply`).

**What current source does (source-verified):**
- `NUT-002 positive` asserts a resolved conflicted nutrition reply is *not*
  `seek_second_opinion`, while `NUT-H3` asserts it *is*; both use the same
  deterministic seed/input, and the RNG derivation yields `seek_second_opinion`.
- `NUT-001 negative` expects `COPPER_RISK`, which is pre-empted by
  `SECOND_OPINION_REQUIRED` and by the unreachable copper branch.
- `actionableNutritionReply` forges a state no real sequence produces, masking
  NUTR-01.

**Exact fix:** align the tests with the conflict-rewrite design (or fix
NUTR-01 so the tests exercise the real path), and add a regression that runs
booking → resolve → second opinion → apply without forging persisted state.
**Positive regression:** the full real sequence changes the ration once.
**Negative regression:** unresolved or uncleared replies change nothing.

---

## Implementation status (2026-12-31)

All nine findings were implemented and verified against the current tree. The
original audit evidence above is preserved unchanged.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| NUTR-01 | High | Implemented and verified | `src/farmbench/engine/consultation.ts` — `effectiveConsultSuggestion`, `resolveSecondOpinion`, `applyNutritionistAdvice`, `consultEnablingTool`, `consultationAlerts`; `src/farmbench/tools/registry/consultation.ts` (status `effectiveSuggestion`) | `NUTR-01`, `NUT-001 positive`, `NUTR-02` in `tests/unit/entity-readiness/contractors-nutritionist.test.ts`; `tests/consultation-conflict.test.ts`; `tests/unit/contractfixes-consultation.test.ts` |
| NUTR-02 | Medium | Implemented and verified | `src/farmbench/engine/consultation.ts#applyNutritionistAdvice` — drawn mineral lots add `inventoryKg`, stamp `lastProductId`; no minerals seam when no mineral lot is drawn | `NUTR-02`, `NUT-M1` |
| NUTR-03 | Medium | Implemented and verified | `consultation.ts` (`ConsultationRecord.herdId`, `requestConsultation`, `applyNutritionistAdvice`), `tools/registry/consultation.ts` (`herdId`/`herd_id` schema + handler), `state/invariants-extra.ts` | `NUTR-03`, `NUT-001 negative` |
| NUTR-04 | Medium | Implemented and verified | `consultation.ts#applyNutritionistAdvice` (optional `mineralProductId`, copper gate before completeness/hazard); `tools/registry/consultation.ts` schema; `tools/registry/w3-read-tools.ts#assess_copper_risk` now returns `assessCopperRisk` (`band`, `recommendedProductId`) | `NUTR-04`, `NUT-001 negative (copper)`, `NUT-L6` |
| NUTR-05 | Medium | Implemented and verified | `consultation.ts#advanceConsultationNight` — state-derived `advisoryBasis`, confidence shift and `change_plan` preference; `NutritionAdvisoryBasis` type; invariants validation | `NUTR-05` |
| NUTR-06 | Low | Implemented and verified | `consultation.ts#consultationFeeCents`; `tools/registry/consultation.ts` status `specialists[].feeCents` + description; `lat.md/information-programs.md#Professional consultations` | `NUTR-06`, `NUT-M6` |
| NUTR-07 | Low | Implemented and verified | `consultation.ts#applyNutritionistAdvice` — non-actionable no-op returns before conflict/inventory/completeness/hazard/copper gates | `NUTR-07`, `NUT-M5` |
| NUTR-08 | Low | Implemented and verified | `consultation.ts#requestConsultation` — duplicate window excludes expired/resolved/second-opinion/low-quality records and scopes by `herdId` | `NUTR-08` |
| NUTR-09 | Low | Implemented and verified | `tests/unit/entity-readiness/contractors-nutritionist.test.ts` (stale NUT-002/NUT-003/NUT-005/NUT-L7 contracts aligned; real-sequence fixtures); existing conflicting suites updated | `NUTR-01..NUTR-08` regressions; full file 43/43 pass |

### Intentional behavior changes

- A conflicted nutrition reply still resolves as `seek_second_opinion`, but the
  pre-rewrite intent is now restored into `suggestion` once
  `resolveSecondOpinion` clears and the bulletin delivery day arrives; before
  clearance `apply_advice` returns `SECOND_OPINION_REQUIRED`.
- `apply_advice` now rejects an ambiguous multi-herd target with
  `VALIDATION_ERROR` (`enablingTool: manage_consultation action=status`) instead
  of silently choosing `dairy_cow`/`livestock[0]`.
- A nutrition reply over an incomplete ration or deficient mineral cover gets a
  small bounded confidence boost and prefers `change_plan`; the state-derived
  basis is persisted as `advisoryBasis`.
- `apply_advice` accepts optional `herdId` and `mineralProductId`; the
  `manage_consultation` status payload gains `effectiveSuggestion`, `herdId`,
  `advisoryBasis`, and per-specialist `feeCents`.
- `request_consultation` and `manage_consultation` schemas accept `herdId` /
  `herd_id`.

### Verification commands run

- `bun test tests/unit/entity-readiness/contractors-nutritionist.test.ts` — 43
  pass, 0 fail (202 expect calls).
- `bun test tests/consultation-conflict.test.ts tests/unit/contractfixes-consultation.test.ts`
  — 14 pass, 0 fail.
- `bun test tests/consultation-alias.test.ts` — 5 pass, 0 fail.
- `bun test tests/unit/w3-read-tools.test.ts tests/consultation-conflict.test.ts`
  — 19 pass, 0 fail.
- `bunx biome check` on all touched files — clean.
- Scoped `tsc --noEmit` via a temporary tsconfig timed out after 150s on this
  machine (environment-limited); no type errors were reported before the
  timeout.
- `bunx lat check` — repo-wide pre-existing failures (298 errors, none in
  `lat.md/information-programs.md`); the edited section introduced no lat
  errors.
