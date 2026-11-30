# Findings and fixes — `hauling` (Custom grain haul) (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Booked hires are honestly recorded-only; productless immediate hires now refuse with `ENABLING_TOOL_REQUIRED`. Economic result: No profitability claim; an immediate haul with a lot still moves grain outside the slot-checked delivery gates.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`.

## Open findings

## HL-01 — High: Immediate hire is not recorded-only and bypasses delivery gates

**Where.** `hire-contractor.ts:711-755` accepts `lotId` + positive `bushels`; `:1082-1112` builds `WO-CONTRACTOR-HAUL` and calls `applyHaulWorkOrder` (`crop-haul.ts:139-227`), which debits the lot and credits an elevator receiving lot plus a `storage` handling fee. `haulLoadGate` (`crop-haul.ts:59-127`, GVW/axle/payload) and receiving-slot `SLOT_FULL` checks (`logistics.ts:643-655,1233-1262`) are not called by the hire handler. Without a lot it returns `ENABLING_TOOL_REQUIRED: schedule_delivery` (`:728-739`), and the future branch is recorded-only (`hire-contractor.ts:570`, `coop-system.ts:1141-1146`).

**Impact.** The prompt's defining "recorded only — no field effect, distinct from elevator haul" contract is false on the immediate path: paying 700–1750¢/acre can move grain and bypass both receiving capacity and the load gate. The tool description discloses this branch, so the defect is gate separation rather than a hidden lie.

**Fix.** Make every `hauling` hire recorded-only (remove the immediate `applyHaulWorkOrder` branch) or gate it through `haulLoadGate` and the same receiving-slot authority, and stop labelling the response recorded-only when it moved grain.

- **Positive regression:** A booked hire posts cost and crew-days only.
- **Negative regression:** Any immediate movement fails without receiving-slot and `haulLoadGate` checks; a cancelled hire leaves no phantom receivable.

**Evidence class:** source-verified.

---

## HL-Q9 — Low: Published quote surface is nine weeks, not eight

**Where.** `machinery.ts:630,1899-1900` uses 9; observation uses 8 (`observe-views.ts:2996`); horizon `currentWeek + 8` (`hire-contractor.ts:454`).

**Impact.** Provider reads advertise one more week than documented.

**Fix.** Unify week count, horizon and contract.

- **Positive regression:** Both reads show the documented count.
- **Negative regression:** Beyond-horizon bookings fail specifically.

**Evidence class:** source-verified.

---

## HL-BELOW — Medium: Below-quote offered rate rejected only on future bookings

**Where.** Future branch `hire-contractor.ts:526-543`; immediate branch `:682-687` ignores a lower offer.

**Impact.** No cash mint, but asymmetric validation is agent friction.

**Fix.** Apply integer/≥quote validation on both paths.

- **Positive regression:** At-or-above quote succeeds and below-quote fails on both paths.
- **Negative regression:** At-or-above quote succeeds and below-quote fails on both paths.

**Evidence class:** source-verified.

---

## HL-ROUND — Low: Quote rounds to whole cents, not `ceil(rateCents/10)`

**Where.** `commercial-helpers.ts#contractorRate:16-29` uses `Math.round`.

**Impact.** Up to 5¢/acre drift from the documented dime rule.

**Fix.** Centralise advertised rounding in `contractorRate`.

- **Positive regression:** Quote and floor agree.
- **Negative regression:** One-cent-below offers rejected.

**Evidence class:** source-verified.

---

## HL-PENALTY — Low: `ContractorBooking.cancellationPenaltyCents` has no live reader

**Where.** `contractor-capacity.ts:277,393`; live charges use `cancellationPenaltyFromCostCents` in `hire-contractor.ts:646`, `machinery.ts:1947`, `coop-system.ts:487-491`.

**Impact.** Inert, potentially divergent field.

**Fix.** Drop or recompute from locked cost.

- **Positive regression:** All forfeitures are locked-cost-derived.
- **Negative regression:** All forfeitures are locked-cost-derived.

**Evidence class:** source-verified.

---

## HL-OBSSEED — Medium: Observation booking capacity uses hardcoded seed `farmbench`

**Where.** `observe-views.ts:2946-2952` vs `:2969-2973`.

**Impact.** Non-default seeds can mislead recovery decisions.

**Fix.** Use `options.seed ?? "farmbench"` at `observe-views.ts:2947`.

- **Positive regression:** Observation and market read agree for the same seed.
- **Negative regression:** Observation and market read agree for the same seed.

**Evidence class:** source-verified.

---


## Resolved since the prior audit

- **Recorded-only future booking persisted** — `hire-contractor.ts:570,593` writes `effectKind:"recorded_only"`, and `coop-system.ts:1141-1146,1190` settles cost without grain movement and says so in the notice. Evidence: `source-verified`.
- **Productless immediate haul refused with enabling tool** — `hire-contractor.ts:728-739` returns `ENABLING_TOOL_REQUIRED` naming `schedule_delivery`. Evidence: `source-verified`.
- **Idempotent haul writer** — `applyHaulWorkOrder` keys the received lot id `L-<order.id>-ELEV` and returns unchanged state when it already exists (`crop-haul.ts:144-146`). Evidence: `source-verified`.
- **Night +2/−3 and forfeiture** — `coop-system.ts:501-559,1171-1198`. Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.

- **Resolved:** Recorded-only future booking — `hire-contractor.ts` writes `effectKind:'recorded_only'`; `coop-system.ts` settles cost without grain movement. Evidence: **source-verified**.
- **Resolved:** Productless immediate haul refuses with `ENABLING_TOOL_REQUIRED` naming `schedule_delivery`. Evidence: **source-verified**.
- **Resolved:** Idempotent haul writer keys the received lot id and returns unchanged state on replay. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: HL-01 (immediate haul moves grain while labelled recorded-only) remains High. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
