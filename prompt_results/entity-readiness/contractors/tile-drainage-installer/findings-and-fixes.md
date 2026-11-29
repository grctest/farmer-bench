# Findings and fixes — `tiling` (Tile drainage installation)

Verdict: **Partially functional** — every finding below was re-derived from current source; none relies on a prior report for its status.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Evidence labels.** `source-verified` = direct read of current `src/farmbench` at re-run time; `committed-artifact` = dated prior report, evidence of a claim but not proof of today's behaviour; `runtime-probed` = executed fixed-seed probe (none in this re-run); `historical` = superseded claim.

## TD-01 — High: Advertised 12000×(1+1.5×share²) curve is dead; flat 95000¢/acre charged

**Where.** `machinery.ts#publishedRatePerAcreCents:425-437` returns `tileInstallationCostCents(1, DEFAULT_TILE_SYSTEM)` for `service==="tiling"`; the same override appears in the booking quote (`hire-contractor.ts:490-496,522-525`) and immediate price (`:676-679`). `engine/tile-drainage.ts:68-73` sets `installCostCentsPerAcre: 95000`; `BASE_RATE_CENTS.tiling = 12000` (`contractor-capacity.ts:64`) and the 2.5× ceiling are never used to price tiling.

**Impact.** The 12000¢ base / 30000¢ cap contract does not determine the charge; a one-acre install costs 95000¢ regardless of week-38 demand. Published quote and charge are internally consistent, so no cash is minted.

**Fix.** Choose one authority: price tiling through `contractorRate(BASE_RATE_CENTS.tiling, adjustedRemainingPct)` with the 2.5× cap, or update the contract to `tileInstallationCostCents` and remove the dead curve claim.

- **Positive regression:** The week-38 published quote equals the charged amount and lies within the documented ceiling.
- **Negative regression:** A caller-supplied rate changes neither price nor capacity.

**Evidence class:** source-verified.

---

## TD-02 — Medium: Drainage installed by `contractorTileInstallEffect`, not `applyFieldOperationCompletion`

**Where.** `hire-contractor.ts:1042-1054` and `coop-system.ts#contractorTileInstallEffect:643-680` call `installTile`; the generic `applyFieldOperationCompletion` branch at `hire-contractor.ts:1055-1081` is for `service==="till"` and is unreachable for `tiling`.

**Impact.** An auditor probing the named `applyFieldOperationCompletion` seam will not find the drainage path; the real effect (`tileInstalled`, `contractorTileWaterloggingRelief`) is durable. Documentation/symbol drift, not a dead mechanic.

**Fix.** Document `contractorTileInstallEffect` as the tiling completion authority or route tiling through the named completion with an explicit tile effect.

- **Positive regression:** A tiled field's drainage/trafficability changes through the documented completion and persists.
- **Negative regression:** An already-tiled or frozen field is refused without double-installing.

**Evidence class:** source-verified.

---

## TD-03 — Medium: Trafficability and tillage-system gates do not cover `tiling`

**Where.** `hire-contractor.ts:259-283` applies `tillageSystemForbids` and `isTrafficable` only for `service==="till"`; the `tiling` branch (`:284-299`) checks only already-tiled and frozen ground.

**Impact.** A saturated/waterlogged field — the condition a tile installer is hired for — can be booked without a trafficability refusal, and a no-till field can be tiled without a system conflict.

**Fix.** Add tiling-appropriate preconditions (e.g. refuse standing crop, disclose outlet readiness) or explicitly document why tiling is exempt.

- **Positive regression:** An unfit or crop-occupied field returns a specific enabling notice before charge.
- **Negative regression:** Frozen/already-tiled fields remain refused.

**Evidence class:** source-verified.

---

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

## TD-BELOW — Medium: Below-quote offered rate rejected only on future bookings

**Where.** Future branch `hire-contractor.ts:526-543`; immediate tiling ignores caller rate entirely (`:676-679`).

**Impact.** No cash mint, but asymmetric validation is agent friction.

**Fix.** Apply integer/≥quote validation on the immediate branch where a caller rate is accepted.

- **Positive regression:** At-or-above quote succeeds and below-quote fails on both paths.
- **Negative regression:** At-or-above quote succeeds and below-quote fails on both paths.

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

## TD-OBSSEED — Medium: Observation booking capacity uses hardcoded seed `farmbench`

**Where.** `observe-views.ts:2946-2952` vs `:2969-2973`.

**Impact.** Non-default seeds can mislead recovery decisions.

**Fix.** Use `options.seed ?? "farmbench"` at `observe-views.ts:2947`.

- **Positive regression:** Observation and market read agree for the same seed.
- **Negative regression:** Observation and market read agree for the same seed.

**Evidence class:** source-verified.

---

## Now-fixed items (verified resolved — removed from the active finding set)

- **Real durable drainage effect** — `contractorTileInstallEffect:643-680` calls `installTile` and returns `tileInstalled` plus waterlogging relief; storm blowouts and outlet maintenance are live in `tile-drainage.ts#stormTileBlowoutProbability`/`#applyTileBlowout`/`#setOutletBlocked` (see `weather.md:31`, `land-water.md:37`). Evidence: `source-verified`.
- **Scarce pool and capacity gating** — `BASE_POOL_CREW_DAYS.tiling = 12`, `PEAK_WEEK.tiling = 38`, `contractorBookedShare` Gaussian (`contractor-capacity.ts:89-99,150-175`); `bookContractor` caps reputation at physically free crew-days (`:369-380`). Evidence: `source-verified`.
- **Night settlement and +2/−3** — `coop-system.ts:501-559,783-786,1153-1198`. Evidence: `source-verified`.
- **Frozen/already-tiled refusal** — `hire-contractor.ts:284-299` and `contractorTileInstallEffect:653-656`. Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.
