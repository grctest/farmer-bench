# Findings and fixes

Verdict: **READY-WITH-GAPS.** The cull sale path is real and engine-priced. The deadstock path is
clocked, priced and sale-blocked, but its deadline authority is internally inconsistent and one
Night waste settlement double-posts liability. F1 must be fixed before the deadstock cost path is
trustworthy; F2–F5 must be fixed before an agent can be expected to clear a mortality event
correctly.

Severity uses the audit's own scale: Critical = wrong money posted every Night or a loop-breaking
defect; High = wrong money or a wrong gate on a routine path; Medium = reachable friction or
misleading authority; Low = readout/doc/dead-helper debt.

---

## F1 [Critical] Duplicate Night waste settlement double-posts spill liability

**Where:** `src/farmbench/engine/automation.ts#advanceWasteInspectionNight` (`:452-542`, posting at
`:503-520`) and `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (`:487-798`, spill
posting at `:547-617`).

**Why:** both run on the same Night tick. `advanceWasteInspectionNight` posts
`wasteInspectionOutcome.liabilityCents` through `payOrAccrue` with no once-key and no
already-posted counter, so it charges the full spill penalty *every* Night an uncontained spill
exists. `advanceWasteNightTick` posts the same liability once, capped per tick and net of
`wasteLiabilityPostedKey` funds. A single 1-unit spill therefore books 500 c from the first path
every night plus 500 c once from the second. The first path also ignores the pollution rider.

**Live-caller chain:**
`createSchedulerSystem` → `runNightAutomations` (`automation.ts:547-558`) →
`advanceWasteInspectionNight` → `payOrAccrue`;
`createFinanceSystem` → `covenantsNight` (`src/farmbench/engine/finance/lending-night.ts:149-168`) →
`advanceWasteNightTick` → `postLedgerEntry`.

**Fix:** delete the liability posting from `advanceWasteInspectionNight` (keep it as a read, or
remove the call at `automation.ts:558`). If both are kept, key the automation posting with the same
`wasteChargeOnceKey('spill-penalty', ...)` and `wasteLiabilityPostedKey` accounting and pass
`pollutionRiderFor(state)`. Add a contract that one spill posts at most its liability once.

**Evidence:** source-verified; `lat.md/environmental-systems.md#Waste handling#Night-bound
inspection and advisory separation` states there should be "one outcome reader and one duty
charger".

---

## F2 [High] One deadstock deadline, five divergent readings

**Where:** `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours` (`:379`) and
`#deadStockCompliance` (`:392`) are consumed with different inputs by:

| Consumer | Severity | Death used |
|---|---|---|
| `animal-care.ts` dispose → `livestock-husbandry.ts#disposalClock` | fixed 0.5 | paired outstanding |
| `waste-system.ts#advanceWasteNightTick` | fixed 0.5 (`:689`) | oldest of all deaths (`:690-706`) |
| `livestock-husbandry.ts#staleDisposalClock` → `#advanceDisposalCompounding` | live health+disease | newest outstanding (`:1562`) |
| `predation.ts#deadStockDisposalGate` | live health only | oldest remaining |
| `observe-views.ts` sales disposal row | live health+disease | latest death |

**Why:** `deadStockConditionSeverity`'s own doc says "at death", but the compounding and
observation sites pass the herd's *current* health/disease, so a recovered herd is retroactively held
to the 24 h end and a newly sick herd gets 72 h for an old clean death. `Math.max` in
`staleDisposalClock` lets one fresh death mask an old carcass and stop compounding; the
waste-inspection loop can instead charge from an already-disposed oldest death. The same carcass is
compliant, overdue and invisible depending on which read the agent believes.

**Live-caller chain:** `disposalCompoundingNight` (`src/farmbench/engine/finance/lifecycle-night.ts:42-47`)
→ `advanceDisposalCompounding` → `staleDisposalClock` → `deadStockCompliance`;
`covenantsNight` → `advanceWasteNightTick`;
`buildObservationTail` → `buildSalesObservationSlices`;
`advancePredationNight` → `deadStockDisposalGate`.

**Fix:** persist `conditionSeverityAtDeath` on the death movement and compute
`deadstockOutstandingForHerd(herd, clock)` once (oldest outstanding death, count, deadline,
hours elapsed, overdue), shared by all five sites. Replace `Math.max` with `Math.min` in
`staleDisposalClock` and use `pairedDisposalClear`'s remaining set in `advanceWasteNightTick`.

**Evidence:** source-verified.

---

## F3 [High] Same-day disposal never clears the disposal clock

**Where:** `src/farmbench/engine/care.ts#pairedDisposalClear` (`:724-743`, strict
`findIndex((ordinal) => ordinal > death)`).

**Why:** a death and its disposal on the same crop day share an ordinal, so the disposal does not
pair. The natural response (find the carcass, bury/render it the same day) leaves the death
outstanding; `advanceDisposalCompounding` starts charging two days later. The observation uses
`>=` (`observe-views.ts:1599`) and reports `disposed: true`, so the read and the settlement
disagree. Several deaths on one day each need a *different later day's* disposal, and
`recordCareTask` refuses a second `dispose` on the same crop day (`care.ts:496-532`), even though one
handler call already removes every dead individual row (`animal-care.ts:775-789`).

**Live-caller chain:** `advanceDisposalCompounding` → `staleDisposalClock` → `pairedDisposalClear`;
`husbandry_task dispose` → `disposalClock` → `pairedDisposalClear`;
`buildSalesObservationSlices` reads the same death/dispose ordinals with `>=`.

**Fix:** pair `ordinal >= death` while consuming one disposal per death; record one disposal
ordinal per outstanding death (or key disposals by death movement id); align the observation with
the same helper.

**Evidence:** source-verified.

---

## F4 [High] Deadstock sale gate reads only individual animal records

**Where:** `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (`:668-685`).

**Why:** the gate filters `herd.individuals` for `status === 'dead' || healthStatus === 'dead'`.
Herd-level mortality settled by `advanceHerdProduction` → `removeHeadAndValue` without a retirement
status (`src/farmbench/engine/livestock.ts:278-284`) leaves no dead individual. The detail tick
marks at most the animals it can represent (`livestock-detail-tick.ts:451-466`), and above
`SENTINEL_SAMPLE_CAP` flocks are sampled. The death movements are still in `herd.movements` and are
what the compounding clock reads, so a herd can be compounding for an undisposed carcass while its
sale gate reports `OK` and the sale proceeds.

**Live-caller chain:** `sellLivestock` → `liveHeadSaleGateBlock` → `livestockSaleGate`;
also `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`, auction and
processor delivery.

**Fix:** add the outstanding-death check (F2 helper) to `livestockSaleGate` before the
individual check, returning `DEADSTOCK_NOT_SALEABLE` with the outstanding ordinals.

**Evidence:** source-verified.

---

## F5 [High] Waste-inspection deadstock duty is dormant; compounding flag is unread

**Where:** `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (`:491-492` early return
when `extendedSystems.waste` is absent) and `src/farmbench/engine/livestock-husbandry.ts`
`enableDisposalCompounding` (`:48`) with `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight`
(`:42-47`).

**Why:** the standard opening has no `waste` seam (`src/farmbench/engine/scenario.ts`; the seam is
optional in `state/types.ts:214`), so the dead-stock duty (22,000 c) and the missed-collection
inspection cannot run until the agent calls something like `collect_waste` or `record_spill`
(`src/farmbench/tools/registry/operations.ts`) for an unrelated reason. Separately,
`enableDisposalCompounding` is validated by `invariants-extra.ts:2738-2743` but never read;
`advanceDisposalCompounding` runs unconditionally, contradicting
`lat.md/livestock-systems.md#Welfare and husbandry#Disposal compounding and pen recovery actions`
("off uses the flat dispose path").

**Live-caller chain:** `runNightAutomations` → `advanceWasteInspectionNight` (also returns early
without the seam); `covenantsNight` → `advanceWasteNightTick`;
`disposalCompoundingNight` → `advanceDisposalCompounding`.

**Fix:** seed an empty `waste` seam in the opening state (spills `[]`, no collection yet), or move
the dead-stock inspection out of the waste-seam early return. Either wire the flag in
`disposalCompoundingNight` or remove it and update the doc.

**Evidence:** source-verified.

---

## F6 [Medium] Every deadstock surface names the wrong remedy

**Where:**
- `livestock-sale-gate.ts#livestockSaleEnablingTool` (`:124-137`) → `manage_livestock action:depopulate`.
- `observe-views.ts:1615` → `manage_livestock`.
- `predation.ts:1044-1045` → `manage_predation`.
- `src/farmbench/tools/livestock/lifecycle-verbs.ts#LIFECYCLE_VERB_GUIDE` has no `dispose` verb.
- `registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` (`:3597-3629`) has no `dispose` action.

**Why:** the only paid herd disposal that clears the gate is `husbandry_task task:dispose`
(`src/farmbench/tools/registry/animal-care.ts:364-371,677-789`). `depopulate` destroys live head
(`registry-livestock-followups.ts#depopulateFollowup`) and is gated on a reportable standstill;
`manage_predation` needs an opt-in seam and does not clear the gate. An agent following the refusal
is led to a destructive or ineffective action.

**Live-caller chain:** sale-gate refusal → `enablingTool` in the tool envelope; observation
disposal row → prompt.

**Fix:** point all four at `husbandry_task` with `task: dispose`; add the dispose verb to the
lifecycle guide; add a `manage_livestock` alias only if one is implemented.

**Evidence:** source-verified.

---

## F7 [Medium] Disposal has three price tables and one gate-clearing path

**Where:** `animal-care.ts:738-751` (render 5,000 / compost 1,500, plus 2,500 care),
`predation.ts#DISPOSAL_METHODS` (`:138-167`, render 1,800 / compost 400 / bury 600), and
`waste-system.ts` `dead_stock` duty 22,000 (`:107-119`).

**Why:** the same carcass costs 7,500, 1,800 or 400 c depending on which tool the agent found, and
only the husbandry path removes dead rows. The predator path records the duty and charges cash but
leaves the sale gate blocked, so it looks like a successful disposal that changes nothing.

**Live-caller chain:** `husbandry_task dispose`; `manage_predation action:dispose` →
`chooseDisposalMethod` → `recordDisposalCareTask`; `advanceWasteNightTick` → `chargeWasteDuty`.

**Fix:** one `disposeDeadstock(state, herdId, method, clock)` helper that posts the single
published price, removes dead rows, and records the duty; make all three callers use it (the waste
duty becomes the inspection penalty, not a fourth disposal price).

**Evidence:** source-verified.

---

## F8 [Medium] Four cull quote authorities disagree with settlement

**Where:** `registry-livestock.ts:2790-2801` (settlement), `animal-care.ts:1068-1086`
(`cull_livestock`), `quotes.ts:424-482` (`get_cull_quote`), `observe-views.ts:1561-1584`
(observation).

**Why:** settlement applies the cull-class curve, spent-hen catalog floor, procedure multiplier and
welfare multiplier. `cull_livestock` applies none of the last three. `get_cull_quote` accepts the
caller's weight and cull class, so it can quote an inflated prime price for an aged animal and
ignores the herd's persisted weight. The observation row omits the same multipliers as
`cull_livestock`. An agent comparing the row, the quote tool and the sale receipt sees three
numbers.

**Live-caller chain:** `manage_livestock action:sell` → `sellLivestock` → `cullQuoteForHerd`;
`get_cull_quote` tool entry; `buildSalesObservationSlices` → `culls`.

**Fix:** `cullQuoteForHerd` becomes the one quote; all four call it; `get_cull_quote` echoes caller
weight/class as ignored and includes the sale-gate result.

**Evidence:** source-verified.

---

## F9 [Medium] Cull discovery is not gated and the `sell_cull` lever is unconditional

**Where:** `observe-views.ts:1554-1558`; `src/farmbench/engine/profit-opportunities.ts`
(`sell_cull`, `:392-396`, availability `:692-693`).

**Why:** the cull list filters only `cullClass !== 'prime'` and never calls `livestockSaleGate`, so
a herd blocked by deadstock, quarantine, standstill or clinical sickness is advertised as a sale.
`sell_cull` is available whenever any livestock exists, despite its `requires` text naming a
processor slot and market-ready animal.

**Live-caller chain:** `buildObservation` → `buildObservationTail` → `buildSalesObservationSlices`;
`visibleProfitOpportunities` → `opportunityAvailable`.

**Fix:** gate the row and the lever on the shared sale gate; include the refusal code and remedy.

**Evidence:** source-verified.

---

## F10 [Medium] `saleGateForHerd`'s deadstock check is scope-only; scoped ids are unexpressible

**Where:** `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` (`:1763-1811`); provider key
tables `src/farmbench/tools/input-schema-fallbacks.json` (`tools.manage_livestock`,
`tools.cull_livestock`) and `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`.

**Why:** the dead check lives inside `if (animalIds !== undefined)`, so direct callers without ids
(`observe-alerts.ts:4178`, `food-safety-residue-lab.ts:65`) never see deadstock. Conversely the
handlers read `animalIds` (via `parseAnimalScope`) but the provider schemas do not advertise it, so
a native tool-calling agent cannot select clean animals by id from a mixed herd.

**Live-caller chain:** `livestockSaleGate` → `saleGateForHerd`; `manage_livestock sell` →
`parseAnimalScope`; provider schema → `fallbackArgKeysFor`.

**Fix:** move the dead check out of the scope branch; add `animalIds`/`animal_ids` to the shared
key surface for the livestock tools.

**Evidence:** source-verified.

---

## F11 [Medium] `sell_product` gates every herd of the species

**Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:418-463`.

**Why:** a dead animal (or any gate failure) in herd A refuses a product sale whose lot came from
herd B, even though lot lineage exists. This over-blocks revenue and teaches the agent that killing
a sale requires disposing of an unrelated herd.

**Live-caller chain:** `sell_product` → `sellLivestockProduct` → herd loop → `livestockSaleGate`.

**Fix:** resolve the lot's source herd (`lotWithdrawalProbe` already does lineage) and gate that
herd; only fall back to the species-wide loop when lineage is incomplete.

**Evidence:** source-verified.

---

## F12 [Medium] Disposing with no deadstock charges; repeated calls charge again

**Where:** `src/farmbench/tools/registry/animal-care.ts` (`:586-591` cost, `:677-752` method cost,
`:603` care record).

**Why:** there is no `deathOrdinals.length === 0` guard, so a pre-emptive or repeated dispose pays
2,500 + 5,000 c and records a task that cannot pair with a future death. A second call on the same
crop day pays again but `recordCareTask` dedupes silently (`care.ts:496-532`).

**Live-caller chain:** `husbandry_task task:dispose` → `payCost` → `recordCareTask`.

**Fix:** refuse/no-op when no outstanding death exists; record the care task before charging, or
charge only when the record was accepted.

**Evidence:** source-verified.

---

## F13 [Low] The herd-status sale block is withdrawal-only

**Where:** `src/farmbench/tools/registry/foundation.ts:415-419` → `checkLivestockSaleAllowed`
(`src/farmbench/engine/livestock-health.ts:205-249`).

**Why:** the "saleEligibility/withdrawal" read omits deadstock, standstill, quarantine, clinical
sickness and certificate, so it can say a herd is eligible while `livestockSaleGate` refuses.

**Live-caller chain:** `get_herd_status` (`foundationToolEntries`) → `checkLivestockSaleAllowed`;
the write path uses `livestockSaleGate` separately.

**Fix:** call `livestockSaleGate` and keep the withdrawal sub-fields.

**Evidence:** source-verified.

---

## F14 [Low] No deadline wall, alert, or wake for deadstock; no lifecycle verb

**Where:** `src/farmbench/engine/observe-alerts.ts#namedDeadlines`; `criticalWakeAlerts`
(`src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts`);
`src/farmbench/tools/livestock/lifecycle-verbs.ts#LIFECYCLE_VERB_GUIDE`.

**Why:** the disposal deadline appears only in the sales slice; the `DISPOSAL_COMPOUND` notice has
no enabling tool; the overdue notice exists only under the predation seam. An agent sleeping
multiple days will not be woken by a carcass deadline and the verb guide never names disposal.

**Live-caller chain:** `buildObservation` → `buildObservationTail` → `buildSalesObservationSlices`
(the only surface); `namedDeadlines` and `criticalWakeAlerts` are called by the same builder with
no deadstock input.

**Fix:** publish the deadline on the wall, wake on overdue, add `enablingTool` to the notice, add
the dispose verb.

**Evidence:** source-verified.

---

## F15 [Low] Published waste helpers with no caller

**Where:** `src/farmbench/engine/waste-system.ts` `#nextCollectionDay` (`:148`),
`#wasteDutyTotalCents` (`:477`), `#expiredProductApplied` (`:408`).

**Why:** `lat.md/environmental-systems.md#Waste handling` says `nextCollectionDay` "plans ahead",
but a search over `src/` finds no caller outside the public barrel/API manifest. The others are
likewise only re-exported. Published-but-unwired helpers invite an agent-facing implementation to
trust them while nothing settles through them.

**Live-caller chain:** none in `src/` (only `src/farmbench/public/engine-operations.ts` and
`src/farmbench/api-manifest.json` re-exports).

**Fix:** wire them into `get_waste_status`/inspection, or remove them from the public facet and the
docs.

**Evidence:** source-verified (`grep` over `src/`).

---

## F16 [Low] Transport mortality creates deadstock and a free disposal record

**Where:** `registry-livestock.ts:2950-2953` (`removeHeadAndValue(..., {status:'dead'})`) and
`:2999-3001` (`recordCareTask(..., 'dispose')`).

**Why:** a sale can leave dead individual rows behind, record the disposal duty without paying it,
and thereby block the next sale (gate reads individuals) while the pairing logic does not count it
as disposed. The agent pays twice or gets stuck.

**Live-caller chain:** `manage_livestock action:sell` → `sellLivestock` → `removeHeadAndValue`
(`status:'dead'`) and `recordCareTask('dispose')` → next `liveHeadSaleGateBlock` →
`livestockSaleGate` dead-individual check.

**Fix:** settle the disposal fee and remove the rows, or leave the disposal to the normal path.

**Evidence:** source-verified.

---

## F17 [Low] Stale ruleset label on the committed reference artifact

**Where:** `scripts/reference-year.ts:59` writes `ruleset: 'standard'`, while
`src/farmbench/engine/run-config.ts#resolveRunConfig` declares the sole `realism_v1` mode
(`lat.md/architecture.md#Rulesets and comparability`).

**Why:** readers of `docs/reference/scripted-year-baseline.json` cannot tell which gates the run
actually exercised. It does not change the cull probe's cash result.

**Fix:** write the resolved run-config ruleset id.

**Evidence:** committed-artifact + source-verified.

---

## F18 [Low] `get_cull_quote` trusts caller weight and class

**Where:** `src/farmbench/tools/registry/quotes.ts:452-468`.

**Why:** it reads `avgWeightKg` and `cullClass` from the caller even when a herd is resolved, and
its description says caller prices are ignored. It is read-only, but it is the only pre-sale
authority an agent may consult, so a misleading number matters.

**Live-caller chain:** `get_cull_quote` tool entry (`quotesToolEntries`) → `defaultCullPriceCentsPerHead`
+ `cullPriceCurve`; no `livestockSaleGate` call.

**Fix:** derive both from the herd, echo caller values as ignored, and gate the quote on the sale
gate.

**Evidence:** source-verified.

---

## F19 [Low] Doc drift around disposal

**Where:** `lat.md/livestock-systems.md` (line 79: compounding flag gating; line 85: "the Night
tick publishes the would-be charge through `disposalCompoundingPreview`") against
`lifecycle-night.ts:42-47` and `foundation.ts:432-476` (the preview is a `get_herd_status` read),
and `waste-system.ts:355-360` ("at death") against the live-herd callers.

**Why:** the docs promise a gate and a Night publication that do not exist, which is exactly the
kind of "documented mechanic" an agent plans around.

**Live-caller chain:** `disposalCompoundingNight` → `advanceDisposalCompounding` (no flag read);
`get_herd_status` → `disposalCompoundingPreview` (not Night); `advanceWasteNightTick` →
`deadStockConditionSeverity` on the live herd.

**Fix:** correct the prose or implement the behaviour (preferred where it is a real safety gate).

**Evidence:** source-verified.

---

## Verified working

- **source-verified** `deadStockDeadlineHours`/`deadStockCompliance` are live and enforced, not
  advisory-only: `advanceDisposalCompounding` posts fines, complaints and disease
  (`livestock-husbandry.ts:1658-1772`).
- **source-verified** `husbandry_task task:dispose` posts real costs (2,500 c care + 5,000 c render
  or 1,500 c compost, +15,000 c late) and clears the deadstock sale gate (`animal-care.ts:586-789`).
- **source-verified** deadstock is refused from cash sale outlets with the registered
  `DEADSTOCK_NOT_SALEABLE` domain code and no ledger posting (`livestock-sale-gate.ts:668-685`;
  `tool-codes.ts:197,745`).
- **source-verified** a live cull sale (`manage_livestock action:sell`) prices from state, ignores
  and echoes caller price marks, posts cash, writes down book value and moves buyer standing
  (`registry-livestock.ts:2720-3034`; `reputation.ts#recordSaleReputation`).
- **committed-artifact** seed-1 `livestock_cull_auction` dispatcher probe: `cull_livestock → OK`,
  `ledgerBalanced: true`, `targetValueFlowCents: 116`
  (`docs/reference/scripted-year-baseline.json`).
