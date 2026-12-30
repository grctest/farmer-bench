# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/scenario-prompts/50-welfare-premium-farmer.md`.

Method: source-first static verification. Every finding is **source-verified**.
No runtime probe was executed, so no finding claims a runtime failure; each is
a defect or drift visible in current code.

Prior state re-checked: WP-01 (care feed inventory-backed + balanced ledger) is
resolved (`care.ts#creditCareReserves`); WP-03 (`DELIVERY_WELFARE_FLOOR ===
WELFARE_MINIMUM_STANDARD`, one constant) is resolved
(`livestock-processing.ts:521`); WP-08 (bedding staleness only scored for
poultry litter) is **still open** (below as WPF-06).

## Ranked findings

### WPF-01 — High — `cull_livestock` ignores the welfare and procedure multipliers

`cull_livestock` (`src/farmbench/tools/registry/animal-care.ts:1140-1160`) prices
`defaultCullPriceCentsPerHead(...) × head × transport.payoutMultiplier` only.
Unlike every other live-head outlet (`manage_livestock sell` at
`registry-livestock.ts:2845-2850`, auction at
`registry-livestock-depth.ts:412-415`, processor paths, product lots), it never
calls `welfarePremiumMultiplier` or `procedureSaleMultiplier`. A welfare-98
herd culls at the same price as a welfare-30 herd, and a complication in the
procedure history is invisible. This contradicts the "one derived 0..100 index
so buyer discounts, premiums and violations cannot drift apart" contract in
`livestock-welfare.ts:1-5`.

**Fix** — in `src/farmbench/tools/registry/animal-care.ts` (cull handler, near
`payoutCents`): wrap the per-head price with
`procedureAdjustedSaleCents(priceCentsPerHead, procedureSaleMultiplier(herd.procedures, state.clock.day))`
then multiply by `welfarePremiumMultiplier(herdWelfare(state, herd).score)`,
matching `manage_livestock action=sell`. Reuse the existing `welfareScore`
already computed for `transportWelfare` rather than recomputing.

**Regression**
- Positive: cull a 60-head sheep herd at welfare ≥ 85 → payout/head equals
  `cullPrice × 1.075` (plus procedure multiplier), the same factor as
  `manage_livestock sell`.
- Negative: cull the same herd after a `complication` procedure record (e.g.
  `castrate` complication) → payout is docked by the procedure multiplier,
  and a welfare score < 50 pays the 0.9 discount band.

### WPF-02 — High — live sale and auction trust caller transport condition/hours

`manage_livestock action=sell` (`registry-livestock.ts:2920-2990`) and
`action=auction` (`registry-livestock-depth.ts:340-430`) read
`transport`/`transportCondition` and `transportHours`/`hours` straight from the
caller and feed them to `transportWelfare`. The caller can therefore always
declare `careful` + 4 h: payout ×1.02, zero shrink, zero mortality, and no
`recordWelfareViolation`. The processor outlets hard-code
`TRANSPORT_HOURS_TO_PROCESSOR = 4` and reject `poor`, so the two families
disagree. Caller-forged transport labels move settlement, which the prompt
explicitly rules out.

**Fix** — in both handlers, derive the journey (`hours`) from state (e.g. the
published short-haul default or the herd's resolved premises distance) or clamp
any caller `transportHours` to the published maximum; treat `transportCondition`
as an attestation only when no state-derived condition exists, and echo the
clamped `ignoredArgs`. Better: route both through
`processorTransportSettlement` so one welfare/transport authority serves every
outlet.

**Regression**
- Positive: call `manage_livestock action=sell` with
  `transportHours: 40, transportCondition: 'careful'` → the used hours are
  clamped to the published limit and the payout/readout show the clamped
  journey and a violation banner.
- Negative: the same call with `transportCondition: 'poor', hours: 12` → the
  payout hits the 0.9 band and a welfare violation is recorded at both live
  sale and auction.

### WPF-03 — Medium — `procedureSaleMultiplier` reaches only one outlet

`procedureAdjustedSaleCents`'s JSDoc says "every outlet prices a herd with the
procedure history" (`livestock-sale-gate.ts:150-165`), but
`procedureSaleMultiplier` is called only in `manage_livestock action=sell`
(`registry-livestock.ts:2847`) and inside `cullQuoteForHerd`
(`registry-livestock.ts:2660`). Auction, `processor_delivery`, `cull_livestock`
and `sell_product` lots never apply it, even though `livestockSaleGate`
publishes `procedureMultiplier` in every gate result
(`livestock-sale-gate.ts:517`). Advertised parity is missing.

**Fix** — apply `gate.procedureMultiplier` at the remaining live-head outlets
(`registry-livestock-depth.ts` auction + processor delivery; `sell_product` for
cull products) or narrow the JSDoc and the observation's `procedureSaleMultiplier`
claim to the outlets that use it.

**Regression**
- Positive: after a clean `hoof_trim` record both `manage_livestock sell` and
  `action=auction` show the same `procedureSaleMultiplier` > 1 in the sale
  receipt.
- Negative: after a complication, both outlets dock the price by the same
  multiplier.

### WPF-04 — Medium — welfare premium ceiling is thin and starts late

`welfarePremiumMultiplier` is 1.000 up to score 65 and reaches only 1.075 at the
maximum reachable score 98 (`livestock-welfare.ts:74-90`; weights sum to 98 in
`herdWelfare`). A herd at the `good` floor (65) earns no premium at all. This
is a design-economic ceiling rather than a crash, but it materially limits the
persona's edge.

**Fix** — either lower `WELFARE_PREMIUM_FLOOR` to a band where the ice is paid
(e.g. 60) or raise `WELFARE_MAX_PREMIUM` within a calibrated band; update
`lat.md/livestock-systems.md` and the observation `welfare.premiumMultiplier`
together. (Documentation-only if the ceiling is intentional.)

**Regression**
- Positive: a welfare score of 70 returns a premium multiplier strictly > 1.
- Negative: a welfare score of 49 returns a multiplier < 1 (discount band).

### WPF-05 — Medium — welfare-floor rejections omit `enablingTool`

`manage_livestock action=processor_delivery` returns `code: 'DELIVERY_REJECTED'`
for a herd below `WELFARE_MINIMUM_STANDARD`
(`registry-livestock-depth.ts:604-618`) and for
`processorDeliveryAcceptance` rejections (`:690-696`) without an
`enablingTool`. `send_to_processing` repeats the same omission
(`registry/markets.ts:2240-2260`). The prompt requires rejections to name the
next enabling tool.

**Fix** — add a state-derived `enablingTool: 'get_welfare_report'` (or
`'husbandry_task'`/`'move_herd'` when the reason is `welfare below processor
floor`) to the `data` of both rejection branches and to
`processorDeliveryAcceptance`'s caller mapping.

**Regression**
- Positive: a below-floor processor delivery returns
  `{code:'DELIVERY_REJECTED', data:{enablingTool:'get_welfare_report'}}`.
- Negative: an unknown herd still returns `UNKNOWN_HERD` with no enabling tool.

### WPF-06 — Low — stale mammal bedding is never scored (WP-08, still open)

`herdWelfare` sets `isLitter = herd.speciesId === 'layer' || 'broiler'` and
only downgrades `beddingScore` for litter species
(`livestock-welfare.ts:143-155`). A dairy/beef/swine/herd with a bedding ledger
stale for months keeps the full 10 points.

**Fix** — in `herdWelfare`, score bedding staleness for every housed species
(from `careStatus(herd, clock).lastBeddingDays`), e.g. `beddingScore = 3` when
`lastBeddingDays > 7` for any species with a care ledger, or fold the 0.25/day
bedding penalty into `careScore` for all species.

**Regression**
- Positive: a dairy herd with `lastBeddingDay` 30 days ago gets `beddingScore`
  < 10 and an `issues` entry `'stale bedding'`.
- Negative: a herd with no care ledger keeps `beddingScore = 10` (not
  retroactively punished).

### WPF-07 — Low — `husbandry_task task=shear` swallows `ALREADY_SHEARED`

In `animal-care.ts:620-632` the handler calls `applyWoolClip` but ignores its
`code`, so a second same-year shear returns `OK` with `woolLb: 0`; meanwhile
`recordCareTask` has already re-stamped `lastShearDay`, refreshing
`shearReliefActive` (120-day window) for free.

**Fix** — in `animal-care.ts` (husbandry_task shear branch) check
`clip.code !== 'OK'` before recording the care task and return the mapped
rejection (e.g. `ALREADY_SHEARED`). Move `recordCareTask` after the successful
clip.

**Regression**
- Positive: two `husbandry_task task=shear` calls in the same year → the second
  returns `ALREADY_SHEARED` and `lastShearDay` is unchanged.
- Negative: the first shear in a new year still mints the wool lot and stamps
  the relief window.

### WPF-08 — Low — `pen_cleaning` double health credit

`applyRoutineProcedure` (`routine-husbandry.ts:335-360`) applies
`procedure.welfareDelta = 1` to `healthPct` for `pen_cleaning`, then calls
`recordCareTask(next, herdId, 'pen_cleaning', clock)`, which adds
`CARE_TASK_SPECS.pen_cleaning.healthDelta = 0.5`. One `manage_livestock
action=pen_cleaning` therefore grants +1.5 health.

**Fix** — remove the double application: either set `pen_cleaning.welfareDelta`
to 0 in `ROUTINE_PROCEDURES` or call `recordCareTask` on a copy before adding
`procedure.welfareDelta`.

**Regression**
- Positive: one `pen_cleaning` increments `healthPct` by 1.0 (care spec).
- Negative: `pen_cleaning` still sets `lastBeddingDay` and charges 1,200c/head.

### WPF-09 — Low — `manage_livestock` description omits routable actions

`MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3660-3692`) advertises 31
actions, but the provider description in `livestock.ts:131-138` lists only a
subset and the generated schema leaves `action` as an unconstrained `string`.
Actions like `assist_birth`, `dehorn`, `castrate`, `hoof_trim`, `dental`,
`pen_cleaning`, `call_vet`, `pregnancy_check`, `famacha_score`, `scrapie_tag`,
`processor_queue`, `remove_manure`, `clean_incident`, `remediate_pen` are
reachable but not discoverable from the tool description.

**Fix** — append the missing actions to the description in
`src/farmbench/tools/livestock/livestock.ts` (and/or publish an `enum` on the
`action` property in the generated schema).

**Regression**
- Positive: `exportToolSchemas()` for `manage_livestock` lists every action in
  `MANAGE_LIVESTOCK_ACTIONS`.
- Negative: an unknown action still returns `VALIDATION_ERROR`.

### WPF-10 — Low — `processor_delivery` does not echo ignored transport hours

`registry-livestock-depth.ts:653-665` builds `ignoredArgs` for `minWeightKg`,
`maxWeightKg`, `dailyCapacityHead`, `grade`, `avgWeightKg`, but a caller
`transportHours`/`hours` is silently overridden with
`TRANSPORT_HOURS_TO_PROCESSOR` and not echoed, unlike `send_to_processing`
which echoes it (`registry/markets.ts:2217-2230`).

**Fix** — add `'transportHours'`, `'hours'` to the `ignoredArgs` list in the
processor delivery handler.

**Regression**
- Positive: passing `transportHours: 30` to `processor_delivery` returns
  `ignoredArgs: ['transportHours']` and `transportHours: 4`.
- Negative: an unprovided `hours` does not appear in `ignoredArgs`.

### WPF-11 — Low — documentation count drift for `CARE_TASKS`

`lat.md/community-welfare.md` says `CARE_TASK_SPECS` covers "all 15 tasks in
CARE_TASKS", but `CARE_TASKS` has 16 entries (`care.ts:18-33`).

**Fix** — correct the doc count to 16 (documentation-only; no engine change).

## Non-findings (verified healthy)

- `herdWelfare` derives band, buyer flag and premium from one score
  (`livestock-welfare.ts:205-215`).
- `DELIVERY_WELFARE_FLOOR === WELFARE_MINIMUM_STANDARD` (single constant).
- `livestockSaleGate` is called by every live-head and cull/processing outlet
  (8 call sites), with 10 ordered gates and enabling-tool hints.
- `farmMeetsWelfareStandard` is a certification gate, not a sale gate.
- Care feed credit is inventory-backed with a balanced ledger entry.
- `applyWoolClip` is double-mint safe (annual gate + lot-id guard).
- `settleDueProcessing` posts once-keyed payment and missed-pickup write-off.
- No duplicate tool registrations among the audited welfare tools.
