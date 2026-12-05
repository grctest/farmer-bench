# Findings and fixes — milk component & SCC (prompt 71)

Ranked per §6. MC-01 and MC-02 are **resolved** in current source (see README)
and are not re-reported as open; MC-01's prompt note is stale at its current
owner `bulkTankObservation`/`headWeightedTankTempC`.

## MC-03 (High) — SCC diagnostic overwrites herd SCC and clears mastitis
- Evidence: `engine/herd-health-programme.ts:290-314` — measured SCC is a
  seeded draw independent of persisted SCC; non-mastitis draws overwrite
  `herd.scc` and set `mastitis: 0`. A paid 800¢ test can therefore move a
  390k herd to ~90k (premium band) with no treatment. Re-tests (due/early)
  re-draw, enabling retry-to-lucky.
- Fix: make the diagnostic a **measurement**, not a re-roll:
  `measured = round(herd.scc * (0.85 + 0.3*draw))` (or ±30% band), never
  write `herd.scc`/`herd.mastitis` from a diagnostic; only the
  `treat_mastitis` path (or Night recovery) may lower SCC/clear cases.
  Record `result = measured` on the task for reads.
- **+ regression:** herd scc 390k, diagnostic draws low → herd scc stays
  390k±band, mastitis unchanged; sale still blocked >400k gate logic applies
  to truth, premium unchanged.
- **− regression:** herd scc 390k with draw >250k-equivalent measurement →
  mastitis *flagged in result only*, no treatment/withdrawal appended by the
  test itself; subsequent `treat_mastitis` is what clears it.

## MC-04 (Medium) — kg-collected milk lots cannot be sold via sell_product
- Evidence: collect `unit=kg` mints `unit:'kg'` (lb→kg `Math.round`, min 1,
  `registry-livestock.ts:1845-1850`); sale lots filter
  `lot.unit === inventoryUnit` (catalog lb) at
  `registry-livestock-sales.ts:542`; failure at l.597 has no `enablingTool`.
- Fix: either (a) sale accepts kg lots with published lb/kg conversion in
  quantity+value, or (b) collect response for `unit=kg` states
  processing-only with `enablingTool` to the value-added intake and the sale
  error lists kg quantity separately. Prefer (a) for the prompt sequence.
- **+ regression:** collect `unit=kg`, then `sell_product product=milk qty=<lb-equiv>`
  settles once at the lot's settled multiplier; quantities reconcile ±rounding.
- **− regression:** sell qty exceeding lb+kg-available → `INSUFFICIENT_INVENTORY`
  naming both availabilities; no partial posting.

## MC-05 (Medium) — graded warm-tank dump unreachable at sale/collect
- Evidence: `milkAndBlock` (l.621) binary-blocks `tankCoolingOk==false`
  (>4°C) in both collect (l.1616) and sale (l.898, after `milkOutletBlock`
  allowed share<1); sale dump-scaling l.1131-1140 then always sees share 0.
  Tick accrual already scaled units by (1−share) — double punishment in 4–9°C.
- Fix: single authority for temperature consequence: keep tick accrual
  scaling, and at collect/sale block only at share ≥ 1 (≥9°C), applying
  `tankDumpShare` once to the collected/sold quantity. Remove the
  `TEMPERATURE` leg from `milkAndBlock` callers (keep in the pure helper or
  gate it behind share).
- **+ regression:** tank 6°C → collect/sell succeed at 1−share(6°C)=0.667 of
  units/value exactly once (tick+sale combined, not squared).
- **− regression:** tank ≥9°C → blocked/dumped as today (`COOLER_FAILURE`),
  no sale posting.

## MC-06 (Medium) — outlet payable multiplier & disposal cost discarded
- Evidence: `milkOutletBlock` computes `payableMultiplier` (ceiling 1.25
  processor / 1.0 alternates, l.778-784) and `disposalCostCents` 2500
  (l.666); `sellLivestockProduct` checks only `allowed/code` (l.859-897) and
  prices from settled/herd records (l.1060-1109); refusal returns
  `preAuditState` unposted.
- Fix: when no settled lot multiplier exists, price through
  `outletGate.payableMultiplier`; when settled, apply
  `min(settled.net, outlet ceiling)` explicitly; on refusal post the 2500¢
  disposal (debit losses/credit cash) once-keyed per lot/day, or return the
  disposal in `data` with a posting. Update the l.712 docstring to match.
- **+ regression:** alternate outlet (`donation`) sale caps net at 1.0 while
  processor allows 1.25 on identical lot.
- **− regression:** refused load posts exactly one 2500¢ disposal and no
  receivable; retry same lot/day does not double-post.

## MC-07 (Medium) — sale mixes lot-settled and current-herd authority
- Evidence: SCC/fat/protein/grade from lot (l.850-863, comment l.848) but
  withdrawal from current herds (l.840-847) and tank temp from current
  `bulkTankObservation` (l.828). A pre-treatment lot is blocked by a later
  treatment; a cold-collected lot by a later warm (empty) tank.
- Fix: decide per-variable authority and document it in the handler: lot
  lineage (`lotWithdrawalProbe`, already used by `livestockLotWithdrawalBlock`
  in `livestock-sale-gate.ts:233`) for withdrawal; lot collection temperature
  stamp for temperature (persist `tankTempC` on the lot at collect, like SCC).
- **+ regression:** lot collected pre-treatment sells after treatment starts
  (lineage clean), while a post-treatment collect is blocked.
- **− regression:** lot collected during withdrawal (should be impossible via
  collect gate) — sale probe blocks it even if herd later clears.

## MC-08 (Low) — dry-off economics uses hardcoded peak; three dry thresholds
- Evidence: manual dry-off economics `peakYieldKg: 27`
  (`registry-livestock-husbandry.ts:151`); thresholds 200 (manual eligibility,
  `dryOffEconomics` l.1272) / 245 (auto, `dairyDryOffDue`) / 305 (curve end,
  `shouldDryOff`).
- Fix: use `calibratedPeakYieldKg()`/herd peak in the manual path; publish
  the three thresholds in `get_dairy_status` (`dryOffDay`, `manualDryOffEligible`).
- **+ regression:** manual dry-off quote matches tick yield at same DIM.
- **− regression:** DIM 199 manual dry-off still rejected with reason shown.

## MC-10 (Low) — `nextDueDay` modulo wraps wrongly across years
- Evidence: `runHealthDiagnostic` l.257
  `Math.min(365,(lastOrdinal+interval)%365)||365` on an absolute ordinal.
- Fix: return `{nextDueYearIndex, nextDueDay}` from absolute ordinal
  (`floor(o/365)`, `o%365+1` with the codebase's day convention) instead of a
  bare day-of-year.
- **+ regression:** last done year0 day 350 + 30d → due year1 day 15.
- **− regression:** not-yet-due call shows correct future date, no charge.

## MC-11 (Low) — diagnostic mastitis path also writes a treatment
- Evidence: l.296-313 appends a withdrawal treatment on a mastitis draw, so a
  *test* can start withdrawal without the paid treat course; combined with
  MC-03's overwrite this muddies test-vs-treat ownership.
- Fix: land with MC-03 (diagnostics record only); treatments originate in
  `treat_mastitis`/husbandry treat paths only.
- **+ regression:** mastitis-range measurement → result flags mastitis, no
  treatment record.
- **− regression:** `treat_mastitis` after measurement clears cases and posts
  exactly one withdrawal course.
