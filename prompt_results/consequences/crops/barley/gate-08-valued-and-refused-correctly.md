# Gate 8 — Valued and refused correctly

**Verdict: Partial** (source-verified)

**Shared truth at most outlets (working):**

- `cropQualityRefusal` (barley branch) refuses on `donAdjustedMycotoxinRisk >= 50` → `sample`/zero payable; on malting grade, computes the malting refusal from moisture, germination and protein.
- `effectiveGradeForLot` grades `sample` when persisted `refusalReason` exists, when the mycotoxin risk reaches `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`, and applies bruise caps.
- `settledLotPriceCents` resolves `resolvedGrade` (DON ≥50 → sample; malting with germination <95 → feed; bruise; severe moisture) and applies `GRADE_DISCOUNTS` and `BARLEY_MOISTURE_DOCK_ROWS` (13.5→8 c, 15→18 c).
- `sell_spot` and `co-op delivery` reject moisture above the catalog severe gate (15 %) through `elevatorMoistureDisposition` (`ELEVATOR_REJECTED`, enabling `manage_storage` dry_batch); `settle_elevator` uses `assertLotSaleable` for the same gate.
- `settle_specialty_contract` for `malting_barley` requires a persisted contract, recomputes the claim from `lot.harvestReport`, `lot.moisturePct`, `lot.donRiskPct`, `lot.fusariumRejected` and a harvested grade of `malting`; caller price keys are echoed in `ignoredArgs`. A feed/DON lot cannot be relabelled to malting there.

**Valuation defect (F1):** in `src/farmbench/tools/registry/logistics.ts` (`settle_elevator`, ~lines 1950–1995), after `effectiveGrade` is computed from the aged lot, the malting block runs whenever `cropId === 'barley' && (lot.grade === 'malting' || lot.grade === 'feed')` and builds `specsMet` from `lot.harvestReport.germinationPct` (the harvest snapshot) rather than the aged `lot.germinationPct`/`effectiveGrade`. A malting lot that storage-aged to `feed` (e.g. germination decayed below 95 or `grainGradeAfterStorageDays` downgrade) still satisfies the stale harvest report and is paid `price + 150 c/bu` (`MALTING_PREMIUM_CENTS_PER_BU`) instead of the feed price or `price − 40`.

**Anti-laundering:** lot splitting cannot change persisted quality; donation/feed diversion, forced sale and insurance paths share `settledLotPriceCents`/`effectiveGradeForLot`; a `feed` or DON lot never earns the malting price in `sell_spot`, `food_hub` or specialty contract. The exception is the `settle_elevator` block above.

Other outlet notes (F8): `coop_contract` channel omits `barley`; malting buyers are reached via `spot_elevator`, `food_hub` and the `malting_barley` specialty contract; `feed_mill` is a haul/receiving buyer key, not a separate settlement channel.
