# Stage 9 — Profit, invariants and repeatability

**Verdict: Not verifiable** (economics not runtime-probed); technical support partially functional (PH-A3 Medium, PH-A4 Medium). All rows `[source-verified]` unless marked `[committed-artifact]`.

## Evidence matrix

| Gate | Status | Evidence / exact symbol | Class |
|---|---|---|---|
| NAV — line structure counted once | Pass | `buildPostharvestLine` appends structure `:419-429`; `scoring.ts#collectRawSums` structures bucket `:790-796`, `#structureNavBasisCents` `:431-437`, `#computeNav` `:1032` | source-verified |
| NAV — graded lots counted once | Pass | `scoring.ts#collectRawSums` sums `lot.valueCents` `:771-775` | source-verified |
| Invariants survive the tick | Pass | `tick.ts#runTick` calls `assertStateInvariants(current)` `:117`; `invariants-extra.ts:149-169` bounds lines (≤8), day keys (≤3), condition | source-verified |
| Shelf life & cash survive the tick | Pass | `advancePostharvestNight` posts cash-neutral write-down; `postLedgerEntry` recomputes cash from ledger `:709-712,858-861` | source-verified |
| Ledger posts once | Pass | disposal uses `postOnceKeyedLedgerEntry` `:824-850`; process/build use single `postLedgerEntry`; guards precede posts | source-verified |
| Engineering economics line-specific¢ | Pass (static) | capital `:50-100`, labour `labourMinutesPerKg * consumedKg * 30` `:594-598` (no `/60`), energy `:599`, trim `:604`, premium `:617-626` | source-verified |
| Income timing / spoilage reversal | **Partial** | premium credited to `other_income` at processing `:684-697`; 0.6 write-down reverses only part (**PH-A3**) | source-verified |
| Repeat second season | Present (static) / not proven | lines persist in `extendedSystems.postharvest`; `processedKg` pruned to 3 keys; no runtime replay | source-verified |
| 365-day technical run / economics | **Not verifiable** | no dispatcher probe authorized or executed | — |
| Design intent / scoring | Pass | `lat.md/scoring.md`, `lat.md/finance-night.md` | committed-artifact |

## Complete trace

- **Public tool / action & exact schema:** inputs to the year loop are `build_postharvest_line` `[action,kind,lineKind]`, `process_harvest_lot` `[action,lineId,lotId]`, `sell_direct`/`sell_product`, `dispose_expired_finished_good` `[action,lotId,lot_id]`, `get_postharvest_status` `[action]`; `end_phase`/`end_day` advance the clock.
- **Registration & availability predicate:** as stages 2–8; all four line kinds admitted in `field_work` M/A/E; sale tools in `markets`.
- **Handler:** each call mutates state immutably and recomputes `finance.cashCents` from `accountBalanceCents(ledger,'cash')`; `postharvest.ts:408-440,700-731,779-794,853-863`.
- **Engine mutation:** capital debit `equipment`/credit `cash`; processing labor/utilities debit + cash credit + premium `inventory`/`other_income`; Night `losses`/`inventory` haircut; disposal once-keyed `losses`/`inventory`/`cash`.
- **Scheduler/Night caller:** `labor-system.ts#runNightDomainPasses:533-535` runs processing, flower and postharvest Night passes in canonical order each Night; `tick.ts#runTick:117` then asserts invariants.
- **Persisted state & invariants:** `extendedSystems.postharvest.lines`/`processedKg`; graded lot stamps; `structures[]`; `invariants-extra.ts:149-169`; `assertHistoryAndGradedLots` for dated lots (`lat.md/invariants.md` `[committed-artifact]`).
- **Observation / alert:** status, observation view, postharvestAlerts (stage 7) disclose the state an agent would use to plan a second cycle.
- **Ledger / NAV settlement:** `computeNav` (`scoring.ts:1032`) = book NAV buckets including `inventory` (sum of lot `valueCents`) and `structures` (resale basis). The line's capital appears once as a structure; its output appears once as graded-lot inventory. Income timing is PH-A3.
- **Exact source symbol:** `scoring.ts#collectRawSums`, `#structureNavBasisCents`, `#computeNav`; `tick.ts#runTick`; `invariants-extra.ts` postharvest bounds; `postharvest.ts#processHarvestLot`, `#advancePostharvestNight`, `#buildPostharvestLine`.
- **Evidence class:** source-verified (design intent committed-artifact); no runtime-probed claims.

## Technical support vs economics (reported separately, as required)

- **Technical support:** the static wiring supports a 365-day loop — build a line, process lots within daily capacity, age/sell/dispose graded stock, observe state, and survive tick invariants. Caveats: PH-A1 (guard codes → harness faults), PH-A2 (no decommission tool), PH-A3 (income timing), PH-A4 (dead condition). No harness crash or money-mint path was found in the postharvest engine itself.
- **Economics:** **not established.** No seed-1/standard/default/365-day dispatcher run was executed (not authorized). Source arithmetic alone shows the cost/price inputs are engine-controlled and line-specific, but it does not establish that any of the four produce lines is profitable over a season. The prior folder's configuration-specific claim ("wash_pack posts an 18% premium at 0.8 min/kg on 1,200,000c capital") is `[historical]` dated evidence, not a current runtime result; PH-A3 independently shows premium income is recognised before sale.

## Repeatability note

Statically, lines and stock persist across year boundaries (`installedYearIndex` stored, `processedKg` pruned rather than cleared, graded lots remain in inventory until sold/disposed), so a second-season path exists in state. Whether a second 365-day cycle actually reaches terminal state without harness faults was **not** re-probed; PH-A1 is a plausible harness-fault source on that path.
