# Findings and fixes - honey bees

## Resolved since prior audit
The three output directories under `prompt_results/consequences/animals/` were empty at audit start,
so no prior audit artifacts exist to mark resolved or still-open. Old prompt text was treated as
historical only.

---

## B1 (Medium; scope corrected) - Hive resale ignores taint, mite, residue and queen state
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `bees.ts#sellHiveColony` (1952-2011); `apiary-quality.ts#colonyDisposalGrade`
  (717-743); `honeyGradeFromHiveState` (691-709).
- **Why it matters:** `sellHiveColony` refuses only population 0 and `distressed` (health < 50), then
  pays raw `entry.valueCents`. A colony with processing-grade smoke-tainted honey, a chemical-residue
  violation or a heavy mite load but health >= 50 sells at full book value, so the honey grade gate is
  bypassed through the hive outlet.
- **Exact fix:** Price the live sale by `colonyDisposalGrade` (apply the honey grade multiplier), and
  refuse `chemicalResidueViolation` colonies to `dispose_colony` like dead stock.
- **Positive regression:** a healthy A-grade colony sells at `valueCents * 1`; a B/C colony sells at
  the discounted multiplier.
- **Negative regression:** a residue-violating colony must not be sellable at book value (expect a
  refusal code pointing at `dispose_colony`).
- **Re-verified:** `sellHiveColony` still refuses only population 0 and `distressed`
  (health < 50) and then pays raw `entry.valueCents` (bees.ts:1952-2011; price basis
  bees.ts:1448-1454). `colonyDisposalGrade` computes a grade, but the sale consumes only
  `distressed` (apiary-quality.ts:717-743) (source-verified).
- **Correction (enhancement pass):** the scope is broader than stated - the sale also skips
  persisted honey `buyerStanding` and any active treatment withdrawal, although
  lat.md/livestock.md:47 documents that `sellHiveColony` "sells a live hive with buyer standing
  and withdrawal gates". The honey lot itself is not transferred by a hive sale, so the
  "honey grade gate is bypassed" framing is imprecise; the defect is that hive/collateral value
  ignores taint, residue, queen state, standing and withdrawal. Severity stays **Medium**
  (premium-realising exit for defective stock, bounded by `hive_value_cents`).
- **Improved fix:** price the sale with `colonyDisposalGrade` and additionally refuse when the
  honey `buyerStanding` is suspended or a treatment withdrawal is active, routing the colony to
  `dispose_colony`; assert the same refusal in `sell_hive` and `dispose_colony` regression tests so
  the two exits cannot drift.

## B2 - Two divergent drift-exposure authorities
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** engine `bees.ts#beeDriftExposureFactor` (194-253) uses wind, standoff and
  deposition; observation `apiary-quality.ts#driftExposureForPlacement` (814-821) returns proximity
  only for `spray_adjacent` and 0 otherwise; observe-views.ts:2730 reads the latter.
- **Why it matters:** The status/observation an agent sees can report zero drift risk while the engine
  computes non-zero exposure (e.g. `yard` placement downwind), or a different magnitude. Cause and
  severity are therefore not guaranteed to agree with the consequence.
- **Exact fix:** Make one function authoritative (engine `beeDriftExposureFactor`) and have the
  observation call it with the same inputs, or document the observation as a coarse band.
- **Positive regression:** for a given wind/placement/field, observation and engine report the same
  exposure class.
- **Negative regression:** a non-`spray_adjacent` downwind yard must not show 0 while the engine shows
  exposure > 0.
- **Re-verified:** engine `beeDriftExposureFactor` still prices wind, standoff by placement and
  deposition (bees.ts:194-253); observation `driftExposureForPlacement` still returns proximity
  for `spray_adjacent` and 0 otherwise (apiary-quality.ts:814-821), and
  observe-views.ts:2730 reads the observation version (source-verified).

## B3 - Starvation stops costing health once grace is exhausted
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `bees-winter-storage.ts#settleApiaryWinterAndStorage` (77-88);
  `bees.ts#WINTER_STARVATION_GRACE_TICKS` (68-71).
- **Why it matters:** The debit is applied only while `starvationTicks < starvationGraceTicks`.
  At exactly the grace count no further per-tick debit occurs, so a colony with an empty reserve can
  sit at the grace floor until the day-365 / nectar-start deficit assessment. This is deliberate
  ("window settlement takes over") but means prolonged mid-season starvation is under-penalised.
- **Exact fix:** Continue a reduced per-tick debit after grace, or document that the seasonal
  assessment is the only post-grace penalty.
- **Positive regression:** a colony starved past grace still loses health each tick until fed.
- **Negative regression:** a fed colony (ETA > 0) takes no starvation debit.
- **Re-verified:** the starvation debit is still gated by
  `starvationTicks < starvationGraceTicks` (bees-winter-storage.ts:77-88), with the day-365 /
  nectar-start deficit assessment clearing the deficit and ticks (bees-winter-storage.ts:56-70)
  (source-verified). Line drift: `WINTER_STARVATION_GRACE_TICKS = 28` is at bees.ts:71, not
  68-71.

## B4 (Low; herd-health sub-claim invalidated) - assessHiveSiting never rejects
- **Severity:** Low
- **Evidence class:** source-verified (siting); herd-health caller now verified
- **File/symbol:** `apiary-quality.ts#assessHiveSiting` (750-802); `bees.ts:1260-1290, 1819-1831`.
- **Why it matters:** Every hazardous site returns `allowed: true`. The honey/value `hazardFactor`
  is persisted as `sitingHazardFactor` and alerted, and the `herdHealthPerDay` leg now has a live
  caller, so a hazardous yard is priced but never refused. A hazard that only shows a notice is not
  a gate.
- **Exact fix:** Apply `colonyHealthPerDay`/`herdHealthPerDay` in the Night tick, or mark them
  advisory-only and remove from the consequence claims.
- **Positive regression:** hives on a stock route reduce both colony and herd health that Night.
- **Negative regression:** a stock-proof yard applies zero per-day penalty.
- **Correction (enhancement pass):** the herd-health leg is now consumed -
  `herdHazardPerTick += siting.herdHealthPerDay / 4` at bees.ts:1273-1274 and applied to every
  herd with `head > 0` at bees.ts:1819-1831 (source-verified), so the original "not found
  consumed" claim is invalidated. The siting half stands: all four branches of
  `assessHiveSiting` return `allowed: true` (apiary-quality.ts:756-801).
- **Improved fix:** keep the priced penalty, but either return `allowed: false` for
  `stock_route`/`water_point` when no stock-proof plan exists, or drop the `allowed` field so no
  caller can mistake the advisory for a gate.

## B5 - `effectiveHives` ignores queen status
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `bees.ts#effectiveHives` (783-797).
- **Why it matters:** A queenless colony with population > 0 and decent health still counts toward
  pollination. Pollination service can therefore be claimed by a colony that has lost its queen and
  is on a weekly population decline.
- **Exact fix:** Weight by `queenStatus` (e.g. 0 for `queenless`) in `effectiveHives`.
- **Positive regression:** a queenright colony counts fully; a queenless one counts 0.
- **Negative regression:** a dead colony (population 0) still counts 0.
- **Re-verified:** `effectiveHives` still reduces over population > 0, health and placement
  factor only - no `queenStatus` term (bees.ts:783-797) (source-verified). Callers
  (agronomy.ts:1242, crop-completion-harvest.ts:1200-1201, observe-alerts.ts:2941) pass the same
  weighting into pollination.

## New findings (enhancement pass)

None. No additional defect in the honey-bee area met the source-verified evidence standard in
this pass.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| B1 | Corrected (scope widened to buyer standing/withdrawal; severity unchanged at Medium) |
| B2 | Confirmed |
| B3 | Confirmed (line drift: `WINTER_STARVATION_GRACE_TICKS` at bees.ts:71) |
| B4 | Corrected (siting half confirmed; herd-health caller sub-claim invalidated at bees.ts:1273-1274, 1819-1831) |
| B5 | Confirmed |
