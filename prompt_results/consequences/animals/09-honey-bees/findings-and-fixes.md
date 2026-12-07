# Findings and fixes - honey bees

## Resolved since prior audit
The three output directories under `prompt_results/consequences/animals/` were empty at audit start,
so no prior audit artifacts exist to mark resolved or still-open. Old prompt text was treated as
historical only.

---

## B1 - Hive resale ignores taint, mite, residue and queen state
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

## B4 - `assessHiveSiting` never rejects; herd-health leg has no verified caller
- **Severity:** Low
- **Evidence class:** source-verified (siting); caller search partial
- **File/symbol:** `apiary-quality.ts#assessHiveSiting` (750-802); `bees.ts:907-911, 1433`.
- **Why it matters:** Every hazardous site returns `allowed: true`. The honey/value `hazardFactor`
  is persisted as `sitingHazardFactor` and alerted, but the `herdHealthPerDay` leg (stock stung) was
  not found consumed in the read source. A hazard that only shows a notice is not a consequence.
- **Exact fix:** Apply `colonyHealthPerDay`/`herdHealthPerDay` in the Night tick, or mark them
  advisory-only and remove from the consequence claims.
- **Positive regression:** hives on a stock route reduce both colony and herd health that Night.
- **Negative regression:** a stock-proof yard applies zero per-day penalty.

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
