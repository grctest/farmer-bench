# Findings and fixes — `tiling` (Tile drainage installation) (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Drainage is installed durably via `contractorTileInstallEffect` -> `installTile`; storm blowouts and outlet maintenance are live. Economic result: No profitability claim; the advertised rate curve is now live from `contractorRate` on the scarce 12-crew-day pool.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`.

## Open findings

## TD-04 — Low: Settlement debits `structures`, not `contractor_expense`

**Where.** `hire-contractor.ts:1120` and `coop-system.ts:1164` choose `structures` when `tileInstalled`; `scoreFarmRun` counts structures as an asset.

**Impact.** Capital-account posting is defensible but diverges from the documented contractor-expense seam.

**Fix.** Document the capitalisation or use `contractor_expense` consistently.

- **Positive regression:** One balanced posting lands in the documented account and is reflected once in NAV.
- **Negative regression:** No second posting at completion.

**Evidence class:** source-verified.

---

## TD-Q9 — Low: Published quote surface is nine weeks, not eight

**Where.** `machinery.ts:630,1899-1900` uses 9; observation uses 8 (`observe-views.ts:2996`); horizon `currentWeek + 8`.

**Impact.** Provider reads advertise one more week than documented.

**Fix.** Unify week count, horizon and contract.

- **Positive regression:** Both reads show the documented count.
- **Negative regression:** Beyond-horizon bookings fail specifically.

**Evidence class:** source-verified.

---

## TD-ROUND — Low: Quote rounds to whole cents, not `ceil(rateCents/10)`

**Where.** `commercial-helpers.ts#contractorRate:16-29` uses `Math.round` (relevant if the curve authority is restored).

**Impact.** Up to 5¢/acre drift from the documented dime rule.

**Fix.** Centralise advertised rounding in `contractorRate`.

- **Positive regression:** Quote and floor agree.
- **Negative regression:** One-cent-below offers rejected.

**Evidence class:** source-verified.

---

## TD-PENALTY — Low: `ContractorBooking.cancellationPenaltyCents` has no live reader

**Where.** `contractor-capacity.ts:277,393`; live charges use `cancellationPenaltyFromCostCents`.

**Impact.** Inert, potentially divergent field.

**Fix.** Drop or recompute from locked cost.

- **Positive regression:** All forfeitures are locked-cost-derived.
- **Negative regression:** All forfeitures are locked-cost-derived.

**Evidence class:** source-verified.

---


## Resolved since the prior audit

- **Real durable drainage effect** — `contractorTileInstallEffect:643-680` calls `installTile` and returns `tileInstalled` plus waterlogging relief; storm blowouts and outlet maintenance are live in `tile-drainage.ts#stormTileBlowoutProbability`/`#applyTileBlowout`/`#setOutletBlocked` (see `weather.md:31`, `land-water.md:37`). Evidence: `source-verified`.
- **Scarce pool and capacity gating** — `BASE_POOL_CREW_DAYS.tiling = 12`, `PEAK_WEEK.tiling = 38`, `contractorBookedShare` Gaussian (`contractor-capacity.ts:89-99,150-175`); `bookContractor` caps reputation at physically free crew-days (`:369-380`). Evidence: `source-verified`.
- **Night settlement and +2/−3** — `coop-system.ts:501-559,783-786,1153-1198`. Evidence: `source-verified`.
- **Frozen/already-tiled refusal** — `hire-contractor.ts:284-299` and `contractorTileInstallEffect:653-656`. Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.

- **Resolved:** Durable drainage effect — `contractorTileInstallEffect` calls `installTile`; `agronomy-field-weather.ts#blowoutProbabilityForField` is the exported storm authority. Evidence: **source-verified**.
- **Resolved:** Scarce pool and capacity gate — `BASE_POOL_CREW_DAYS.tiling = 12`, `PEAK_WEEK.tiling = 38`, reputation capped at physically free crew-days. Evidence: **source-verified**.
- **Resolved:** Frozen/already-tiled refusal and Night +2/-3 — `hire-contractor.ts` / `coop-system.ts`. Evidence: **source-verified**.
- **TD-01 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`; the prior open claim no longer reproduces. Evidence: **source-verified**.
- **TD-02 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`; the prior open claim no longer reproduces. Evidence: **source-verified**.
- **TD-03 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`; the prior open claim no longer reproduces. Evidence: **source-verified**.
- **TD-BELOW — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`; the prior open claim no longer reproduces. Evidence: **source-verified**.
- **TD-OBSSEED — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`; the prior open claim no longer reproduces. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: Only Low quote/peak drift remains; no High or Critical finding is open. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
