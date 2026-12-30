# Gate 8 — Valued and refused correctly

**Verdict:** Partially functional (source-verified). Every outlet consumes one state
truth at sorghum's own 450 ¢/bu price and its own moisture/test-weight profile; caller
labels cannot upgrade a lot and a lot cannot be priced as corn. The per-point wet dock is
absent for 14–18 % sorghum (F-02) and light test weight is unreachable (F-06).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `sell_spot` (`markets-tool-sell-spot.ts:123`), `settle_elevator` (`logistics.ts:1486`), `sell_direct` (`market-channels.ts:499`), `sell_contract`/delivery, `donate` (`community.ts:1415`) |
| Registration / availability | `TOOL_REGISTRY`; `settle_elevator` phase `*` |
| Handler | `markets-tool-sell-spot.ts`, `registry/logistics.ts`, `registry/market-channels.ts`, `registry/community.ts` |
| Engine mutation | Price: `settledLotPriceCents` (`market-sale-paths.ts:645`); moisture gate: `elevatorMoistureDisposition`; drying/shrink: `wetLotSettlementAdjustment` (`:495`); grade: `GRADE_DISCOUNTS` (`:408` / `grade-discounts.ts`), `grainGradeAfterStorageDays`, `grainGradeAfterDrying`; refusal: `cropQualityRefusal`; ticket: `buildSettlementTicket` (`elevator.ts:884`) |
| Scheduler / Night caller | `market-system.ts` Night shrink and limit-order settlement; `settle_elevator` guard `ALREADY_SETTLED` |
| Persisted state | lot `grade`, `moisturePct`, `valueCents`, `dryingFeePaidCents`, `elevatorSettlementTicketId`, cash, receivables, inventory removal |
| Observation / alert | `get_inventory`; `ELEVATOR_REJECTED` (`enablingTool: manage_storage`); refusal reasons in `settledLotPriceCents` |
| Recovery action | dry the lot, `donate`, disposal; feed/contract outlet via buyer record |
| Buyer/disposal gate | `assertLotSaleable`; `elevatorMoistureDisposition` (>18 % sorghum rejected); `donationPreconditions`; `refusedSaleDisposal` |
| Ledger/NAV | `postLedgerEntry` credits `netCents` once; NAV removes the lot |
| Symbols | `settledLotPriceCents` (`market-sale-paths.ts:645`), `wetLotSettlementAdjustment` (`:495`), `buildSettlementTicket` (`elevator.ts:884`), `grainHandlingCropIdFor` (`drying.ts:429`), `grainHandlingProfileForCrop` (`drying.ts:434`) |
| Evidence class | source-verified + committed-artifact; no runtime probe |

## Same-truth checks

| Truth | Behavior |
|---|---|
| Reference price | `scenario.ts#buildStartingState` seeds market prices from catalog `base_price` → sorghum **450 ¢/bu**, corn 460 ¢/bu; `settledLotPriceCents` derives from the engine quote, never a caller price |
| Grain-handling profile | `grainHandlingCropIdFor('sorghum') === 'sorghum'` (only `corn_early → corn` aliases); sorghum profile: harvest moisture 20–26 %, safe 13–13.5 %, test weight 56, drying gate 14 %, severe 18 % |
| Grade | `GRADE_DISCOUNTS`: `US No. 1` 0, `US No. 2` 2 %, `US No. 3` 5 %, `high moisture` 12 %, `sample` 15 % |
| Wet 14–18 % | accepted; `high moisture` 12 % haircut; **no per-point fee or scale shrink** because both rates are null (F-02) |
| Wet > 18 % | elevator/spot grain sale rejected with `ELEVATOR_REJECTED` until dried |
| Frost-damaged / low quality | `cumulativeQuality` reduces yield at harvest; grade is not test-weight-led (56 clamp, F-06) |
| Relabel as corn / caller grade | ignored — `settledLotPriceCents` uses state grade and crop price |
| Lot split / second sale | inventory removal + ticket id + `ALREADY_SETTLED` block double sale |
| Donation | refused for held/unsound lots; sound unsellable lots retire once, NAV neutral, no cash |

## Gap

The pool of valid 14–18 % wet sorghum sells with only the flat `high moisture` 12 %
grade haircut because `elevator_drying_fee_cents_per_bu_per_point` and
`elevator_shrink_pct_per_moisture_point` are `null` (F-02). `rankHaulDestinations`
(`logistics.ts:482`) still advertises an 8 ¢/bu/pt fallback that settlement never charges,
so the quotation and settlement disagree.
