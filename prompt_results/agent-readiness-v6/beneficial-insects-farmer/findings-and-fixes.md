# Findings and fixes — the beneficial-insects farmer

> Seed `'1'` (declared, not executed) · Ruleset `realism_v1` · Opening `standard` · Horizon 365
> days / 1,460 ticks. All findings are **source-verified** from current `src/farmbench`.
> No dispatcher probe was run; every positive/negative regression is a static expectation for the
> operator to execute.

Severity rubric (prompt): **Critical** = core-loop blocker, state corruption, harness crash or
money mint; **High** = advertised capability dead, materially misleading, economically
exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material
agent friction; **Low** = localized schema/document/helper drift.

## Severity counts

| Severity | Count | Finding ids |
| --- | --- | --- |
| Critical | 0 | — |
| High | 1 | BI-03 |
| Medium | 3 | BI-01, BI-02, BI-04 |
| Low | 3 | BI-05, BI-06, BI-07 |

| ID | Severity | Status | Title |
| --- | --- | --- | --- |
| BI-03 | High | New (source-verified) | Releasing after `close_period` is a harness fault, not a domain rejection |
| BI-01 | Medium | Still open (re-confirmed at current owner) | Lot-backed release keeps book value and the emptied lot shadows later releases |
| BI-02 | Medium | Still open (re-confirmed at current owner) | Beneficials cover only corn/soybean insect guilds; under-cover release is dead for typical greenhouse crops |
| BI-04 | Medium | New (source-verified) | No committed end-to-end regression ties a release to settled yield/NAV; economics unverified |
| BI-05 | Low | New (source-verified) | `lat.md` credits the advisory `beneficialFieldFactor` as the settlement path; `MIN_SUPPRESSION` never binds |
| BI-06 | Low | New (source-verified) | `manage_greenhouse` provider schema omits `lotId`/`lot_id`; `tool-catalog.md` names a stale owner |
| BI-07 | Low | New (source-verified) | Broad-spectrum insecticide deletes active releases silently, with no notice or alert |

---

## BI-03 (High) — Releasing after `close_period` is a harness fault

**Evidence:** source-verified. `release_beneficials` is phase `M/A/E` (`field-work.ts:1727`) and
so is `close_period` (`finance-tax.ts:385`), so a legal same-tick sequence exists.
`releaseBeneficials` calls `postLedgerEntry` without checking `state.ledger.closed`
(`beneficials.ts:185-197`). `postLedgerEntry` throws a plain `TypeError` when the period is closed
at or after the posting tick (`ledger.ts:162-167`). `classifyToolError` maps an unrecognised
`TypeError` to `HARNESS_ERROR` with `harness: true` (`tool-codes.ts:1017-1030`), and `invokeTool`
records it via `pushHarnessError` (`dispatcher.ts:1558-1568`). `PERIOD_CLOSED` is already a
registered code (`tool-codes.ts:558`) used correctly by `finance-tax.ts:424`. A harness fault is
rubric-adjacent to Critical, but it is gated behind an explicit `close_period` and does not block
the ordinary release loop, so it is ranked High here; the operator may elevate it under a strict
"any HARNESS_ERROR is Critical" policy.

**Where:**
- `src/farmbench/engine/beneficials.ts#releaseBeneficials` (`:129-217`, no closed guard).
- `src/farmbench/engine/ledger.ts#postLedgerEntry` (`:162-167`, plain `TypeError`).
- `src/farmbench/tools/tool-codes.ts#classifyToolError` (`:1017-1030`); `#PERIOD_CLOSED` (`:558`).
- `src/farmbench/runner/dispatcher.ts#invokeTool` (`:1558-1568`); `#pushHarnessError` (`:1074`).
- `src/farmbench/tools/registry/finance-tax.ts#close_period` (`:382-424`, same phase).

**Exact file/symbol fix:**
1. In `releaseBeneficials`, before any lot or ledger mutation, pre-check the close watermark
   exactly as `finance-tax.ts:394-396` does:
   `if (state.ledger.closed === true && (state.ledger.closedAtTick === undefined ||
   clock.ticks <= state.ledger.closedAtTick)) return { ok: false, code: 'PERIOD_CLOSED' };`
   (`BeneficialResult` already has an `{ ok: false; code }` arm, `beneficials.ts:114`).
2. Mirror the guard in `greenhouse.ts#manage_greenhouse` `beneficials` branch before calling
   `releaseBeneficials` (`:193`) so the under-cover path returns the same domain code.
3. Alternatively (or additionally), make `postLedgerEntry` throw a typed `FarmBenchError('PERIOD_CLOSED')`
   instead of `TypeError` so any caller gets a classified rejection rather than a harness fault;
   keep the once-key ordering comment at `ledger.ts:159-161` intact.

**Positive regression (static expectation):** on seed 1, call `close_period` then
`release_beneficials` in the same phase. Expected envelope `code: 'PERIOD_CLOSED'`,
`status: 'rejected'`, `session.harnessErrors` unchanged, `state.inventory`/`field.beneficials`
unchanged. The under-cover path returns the same code.

**Negative regression (static expectation):** before the close, the identical release still posts
exactly one balanced `crop_protection`/`cash` entry and returns `OK`; a release in a later tick
than `closedAtTick` is allowed by the watermark rule and also posts once.

---

## BI-01 (Medium) — A lot-backed release keeps book value and the emptied lot shadows later releases

**Evidence:** source-verified. `consumeBeneficialLot` returns `{ ...lot, quantity:
max(0, lot.quantity − 1) }` with `valueCents` untouched and keeps the zero-quantity lot
(`beneficials.ts:219-229`). `releaseBeneficials` posts only the per-acre `crop_protection`/`cash`
entry (`:185-197`) and never credits `inventory` / debits an input expense.
`scoring.ts#collectRawSums` values NAV inventory as `sum(lot.valueCents)` (`scoring.ts:771-775`).
The lot selector `findIndex(lot.productId === productId && …)` matches quantity 0, and the
following `!(lot.quantity >= 1)` check refuses with `INSUFFICIENT_INVENTORY`
(`beneficials.ts:156-167`), so an exhausted lot sticks and blocks later cash-only releases.
`invariants-extra.ts:2319-2326` checks only non-negative quantity, not value agreement.

**Where:** `src/farmbench/engine/beneficials.ts#consumeBeneficialLot` (`:219-229`),
`#releaseBeneficials` (`:155-167`, `:185-198`), `src/farmbench/engine/scoring.ts#collectRawSums`
(`:771-775`), `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots`
(`:2319-2326`).

**Exact file/symbol fix:**
1. In `consumeBeneficialLot`, take one unit and write its value down:
   `valueTaken = lot.quantity <= 1 ? lot.valueCents : Math.round(lot.valueCents / lot.quantity)`;
   return the lot with `quantity: lot.quantity − 1` and `valueCents: lot.valueCents − valueTaken`,
   dropping the lot entirely when quantity reaches 0 (filter it out of the returned array).
2. In `releaseBeneficials`, post a second balanced entry for `valueTaken` when a lot was
   consumed: debit `crop_protection`, credit `inventory` (mirroring
   `consumeFertilizerInventory`/`applyLimeWorkOrder` in `crop-operations.ts`), using one memo and
   the shared `postLedgerEntry`. Keep the per-acre `cash` posting unchanged.
3. Change the lot selector to match only `lot.quantity >= 1`, and when an explicit `options.lotId`
   names an empty lot, return `INSUFFICIENT_INVENTORY` with the blocker in the error data so the
   refusal is actionable.
4. Extend `assertHistoryAndGradedLots`/`assertCropAnimalCareState` to reject a zero-quantity
   beneficial lot with positive `valueCents`, so a corrupt snapshot cannot be replayed.

**Positive regression (static expectation):** buy one 1-unit, 2,200c `beneficial:lacewing` lot,
release on seed 1: the lot disappears from `get_inventory`, NAV falls by the per-acre charge plus
2,200c, and the ledger has a balanced `crop_protection`/`cash` pair **and** a
`crop_protection`/`inventory` pair. Consume the last unit; the next release without `lotId`
succeeds via the cash-only path.

**Negative regression (static expectation):** a release with no matching lot posts no
`inventory` entry and leaves `state.inventory` untouched; naming an explicitly empty `lotId`
returns `INSUFFICIENT_INVENTORY`; invariants pass after each step.

---

## BI-02 (Medium) — Beneficials cover only corn/soybean insect guilds; under-cover release is dead for typical greenhouse crops

**Evidence:** source-verified. `BENEFICIAL_PROFILES` targets only `soybean_aphid`,
`corn_rootworm`, `two_spotted_spider_mite` (`beneficials.ts:21-54`). `PEST_PROFILES` gives those
guilds `cropIds` of `soybean` / `corn,corn_early` only (`pests.ts:340-381`); no greenhouse crop
(tomato, cucumber, pepper, lettuce, strawberry, flowers) has a beneficial-targeted insect guild.
The under-cover handler rejects with `INCOMPATIBLE_BENEFICIAL` before any charge
(`greenhouse.ts:150-156`, `beneficials.ts#beneficialTargetsCrop:315-322`). The greenhouse counter
that does exist is a free (`costCents: 0`, `greenhouse-climate.ts:640`) humidity-disease
multiplier (`greenhouseDiseaseFactor:214`, `0.15` per release, capped 0.5), not a purchased
insect release matched to a greenhouse pest. So the persona's advertised under-cover biological
control cannot be executed for the crops the greenhouse is built for.

**Where:** `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` (`:21-54`),
`#beneficialTargetsCrop` (`:315-322`), `#cropRelevantPestIds` (`:306-310`);
`src/farmbench/engine/pests.ts#PEST_PROFILES` (`:339-507`);
`src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` `beneficials` branch
(`:127-214`, gate at `:150-156`);
`src/farmbench/engine/greenhouse-climate.ts#releaseGreenhouseBeneficials` (`:612-642`),
`#greenhouseDiseaseFactor` (`:209-221`).

**Exact file/symbol fix:**
1. Add published greenhouse-relevant beneficial profiles (e.g. a whitefly/aphid predator with a
   `targetPestIds` entry that exists in `PEST_PROFILES` for a protected crop) to
   `BENEFICIAL_PROFILES` and register matching provisional/source rows, or add greenhouse crop
   ids to an existing insect profile with a calibrated band. Do not simply relax
   `beneficialTargetsCrop` — that would let a paid release be bought for a crop it cannot affect.
2. In `greenhouse.ts` `beneficials`, keep the paid `releaseBeneficials` call and the
   `ENABLING_TOOL_REQUIRED` prerequisite, but change the rejection to name the enabling discovery
   tool and the compatible guild set, e.g. data `{ fieldId, cropId, compatibleBeneficialIds }`, so
   an agent can recover rather than guessing.
3. Publish the greenhouse disease-suppression basis in `manage_greenhouse action=status`
   (`greenhouse.ts:233-252`) so the agent can see that the counter reduces a *disease* factor and
   is not evidence of insect control; keep `nextTool` pointing at `manage_greenhouse
   action=beneficials` only when a sticky/pest alert is live.
4. If the intended design is that under-cover releases are free disease control rather than paid
   insect control, rename/document the action accordingly and stop routing it through
   `releaseBeneficials`; do not keep both narratives.

**Positive regression (static expectation):** with a greenhouse-enabled tomato field and a
published tomato-targeting beneficial, `manage_greenhouse action=beneficials` returns `OK`,
charges the per-acre cost once, adds a dated greenhouse record, and the nightly recompute keeps the
counter >0 for 28 days while `greenhouseSettlementDiseaseFactor` falls.

**Negative regression (static expectation):** with today's four profiles on a tomato field, the
call returns `INCOMPATIBLE_BENEFICIAL` with no cash posting, no lot consumption and no state
change; the same call on a field without greenhouse climate returns `ENABLING_TOOL_REQUIRED`.

---

## BI-04 (Medium) — No committed end-to-end regression ties a release to settled yield/NAV; economics unverified

**Evidence:** source-verified + committed-artifact. The live compute path is
`fieldPestSuppression` (`agronomy.ts:1715`) → `fieldPestQuality` (`:1694-1755`) → `pestQuality`
written to `dailyQualityProduct` (`:2033`) → `cumulativeQuality` → harvest lot/grade. But no
committed regression drives a release through `createAgronomySystem` and harvest against a
control; the pressure seed is `${seed}:${fieldId}:${cropId}` (`agronomy.ts:915`), so a second field
is not a bit-identical control. `CHANGELOG.md:151` claims "missing settlement/NAV consequences
were posted" for the beneficial/entity audit wave, but BI-01 shows one NAV consequence is still
missing — the claim is a committed artifact, not proof of current behavior. No fixed-seed run was
authorized here.

**Where:** `src/farmbench/engine/agronomy.ts#createAgronomySystem` (settlement call `:1715`,
quality write `:2033`), `#pestPressureComponents` (`:889-917` seed key),
`src/farmbench/engine/beneficials.ts#beneficialSuppression`, `src/farmbench/engine/scoring.ts#collectRawSums`.

**Exact file/symbol fix:**
1. Add a committed paired regression (proposed path `tests/unit/beneficial-settlement.test.ts`):
   one fixed seed, one soybean `F-001` stand, identical field id in both arms; run the agronomy
   tick with `beneficials: []` and with one active release; assert ordering of `cumulativeQuality`
   and harvested `valueCents`, and assert the no-release arm is bit-identical to baseline.
2. Add a corn arm for `corn_rootworm` and a negative arm (winter wheat / `gray_leaf_spot`) with
   factor exactly 1, so a future disconnect between `fieldPestSuppression` and harvest fails.
3. Publish a source-derived economics readout (cost/acre vs bounded preventable loss) in an
   agent-facing view if the benchmark intends this persona to be economically decidable; do not
   claim a measured profit without a run.

**Positive regression (static expectation):** treated arm has strictly higher
`cumulativeQuality` and lot `valueCents` than the control on the same seed; NAV inventory rises
by exactly the lot delta once.

**Negative regression (static expectation):** no-release arm equals pre-beneficials baseline;
an incompatible field yields factor 1 and no quality delta; BI-01's value write-down is reflected
in NAV.

---

## BI-05 (Low) — `lat.md` credits the advisory `beneficialFieldFactor` as the settlement path; `MIN_SUPPRESSION` never binds

**Evidence:** source-verified. `lat.md/precision-agronomy.md:67` says
`beneficialFieldFactor` "scales pest damage in `fieldPestQuality`", but its only callers are
`scout_field` (`field-work.ts:790`) and `activeBeneficialReleaseView` (`beneficials.ts:271`);
settlement uses `fieldPestSuppression` → `cropRelevantBeneficialSuppression` (`agronomy.ts:1715`).
`scout_field` passes a single profile id, so it can show the first/strongest factor while
settlement takes the min over pressured crop-relevant guilds. `lat.md/precision-agronomy.md:71`
says `MIN_SUPPRESSION` floors the multiplier, but with max efficacy 0.4 the smallest factor is
0.6, so the 0.4 floor never binds (`beneficials.ts:63`, `:298`, `:378`).

**Where:** `lat.md/precision-agronomy.md:67`, `:71`;
`src/farmbench/engine/beneficials.ts#beneficialFieldFactor` (`:279-299`), `#MIN_SUPPRESSION` (`:63`),
`#cropRelevantBeneficialSuppression` (`:331-353`);
`src/farmbench/tools/registry/field-work.ts:790`.

**Exact file/symbol fix:**
1. Edit `lat.md/precision-agronomy.md:67` to name `agronomy.ts#fieldPestSuppression` →
   `beneficials.ts#cropRelevantBeneficialSuppression` as the settlement path and label
   `beneficialFieldFactor` advisory/read-only (this is a doc fix only; no source change required
   for correctness).
2. In `field-work.ts#scout_field`, if parity is desired, compute the displayed suppression with
   `cropRelevantBeneficialSuppression(field, stand.cropId, clock, activePestIds)` using the same
   pressured-guild list settlement uses, instead of `beneficialFieldFactor(...profile.id)`.
3. Either remove the `MIN_SUPPRESSION` claim from the doc or publish why the floor exists (a
   future-proof bound) so it is not read as an active mechanic.

**Positive regression (static expectation):** doc and code name the same settlement helper;
scout and settlement suppression agree for a field with two pressured guilds.

**Negative regression (static expectation):** a field with no release still shows factor 1 on
both surfaces; no caller-supplied factor is honoured.

---

## BI-06 (Low) — `manage_greenhouse` provider schema omits `lotId`/`lot_id`; `tool-catalog.md` names a stale owner

**Evidence:** source-verified. `input-schema-fallbacks.json#tools.manage_greenhouse` lists
`['action','beneficial','beneficialId','beneficial_id','fieldId','field_id','mode','setpointC',
'targetHumidityPct','verb']` — no `lotId`/`lot_id` — while the handler reads
`stringArgAny(input, 'lotId', 'lot_id')` (`greenhouse.ts:192`) and dispatch validation admits it
via the broad key set (`registry.ts#validationSchemaFor:260-279`). The provider-visible schema
therefore hides a honoured argument. `lat.md/tool-catalog.md:160` attributes greenhouse tools to
`crop-animal-expansion.ts`, but the current owner is `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`.
The `beneficial` alias is correctly greenhouse-only (field-work fallback keys omit it).

**Where:** `src/farmbench/tools/input-schema-fallbacks.json` `tools.manage_greenhouse`;
`src/farmbench/tools/registry/greenhouse.ts:192`, `:40-285`;
`src/farmbench/tools/registry.ts#validationSchemaFor` (`:260-279`), `#fallbackInputSchema` (`:435-465`);
`lat.md/tool-catalog.md:160`.

**Exact file/symbol fix:**
1. Add `lotId` and `lot_id` to the `manage_greenhouse` array in
   `src/farmbench/tools/input-schema-fallbacks.json` (regenerate with the schema migration script
   so its TS mirror stays in sync), so `exportToolSchemas` and the handler agree.
2. Update `lat.md/tool-catalog.md:160` to name
   `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` as the greenhouse owner.
3. Do not add `beneficial` to `release_beneficials` — its absence there is correct.

**Positive regression (static expectation):** the exported `manage_greenhouse` input schema
declares `lotId`/`lot_id`, and a native caller can pass a beneficial lot to `action=beneficials`.

**Negative regression (static expectation):** `release_beneficials` still refuses `beneficial`
as unsupported; a field-work release with `beneficial_id` succeeds while `beneficial` does not.

---

## BI-07 (Low) — Broad-spectrum insecticide deletes active releases silently

**Evidence:** source-verified. `applySprayWorkOrderCore` drops active beneficial records when
`productId` starts with `insecticide-` (`crop-operations.ts:1108-1128`) and zeros the greenhouse
counter (`:1129-1137`). No notice, alert or result code is emitted; the only user-visible effect
is that the release stops appearing in `activeBeneficialReleaseView` (`beneficials.ts:257-258`).
The deletion itself is correct behaviour; the gap is observability/recoverability.

**Where:** `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (`:1108-1137`),
`src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView` (`:246-275`),
`src/farmbench/engine/observe-alerts.ts#beneficialExpiryAlerts` (`:1146-1158`).

**Exact file/symbol fix:**
1. In the `insecticide-` branch of `applySprayWorkOrderCore`, emit a bounded notice keyed by the
   spray work order id and field id (e.g. `BENEFICIAL-SPRAY-LOSS-<order>-<field>`) listing the
   deleted `releaseId`s, using the same notice writer as other field work-order effects.
2. Add an observation alert (or reuse `beneficialExpiryAlerts`) with
   `enablingTool: 'release_beneficials'` when a release was destroyed, so the agent can re-buy.
3. Keep the `insecticide-` prefix gate and the retention of already-expired records unchanged;
   do not make all sprays destructive.

**Positive regression (static expectation):** applying an `insecticide-*` spray to a field with an
active release produces a notice/alert naming the lost release, and a new release is accepted the
same day (subject to the duplicate/id rules).

**Negative regression (static expectation):** a fungicide/herbicide spray leaves releases and
greenhouse counter untouched and emits no loss notice; an expired release is not reported as lost.

---

## Resolved since prior audit (not re-reported as open)

Re-derived from current source per the prompt's re-audit guard:

- **H-61-1 — resolved.** `beneficials.ts#cropRelevantBeneficialSuppression` (`:331-353`) narrows to
  crop-relevant guilds and, when supplied, pressured guilds, and returns exactly `1` for no
  release/no relevant guild. No catalog-wide minimum remains in settlement.
- **M-61-2 — resolved.** `observe.ts:363-374` publishes `catalogues.beneficials` and
  `maxActivePerField`; `activeBeneficialReleaseView` reaches `scout_field` and field observations.
- **M-61-3 — resolved.** `releaseBeneficials:149-154` filters active records before the cap, and
  `invariants-extra.ts:488-493` uses the same predicate.
- **M-61-1 / L-61-2 — resolved.** `pests.ts#pestProfileIdsForPressure:658-659` appends the
  settled guild; `greenhouse-climate.ts#advanceGreenhouseNight:438-439,510-511` recomputes the
  counter nightly from dated records.
- The historical entity-readiness `BEN-W5`/`BEN-W6` concerns are now captured as BI-01; the
  historical `BEN-W12` is BI-03; `BEN-W11`/`BEN-W15` are BI-05; `BEN-W10` is folded into BI-06;
  `BEN-W13` is BI-07. They are not counted twice. Historical `BEN-W1` is now BI-04.

No test suite, full check chain, live provider or fixed-seed dispatcher probe was run; all
positive/negative regressions above are static expectations for the operator.
