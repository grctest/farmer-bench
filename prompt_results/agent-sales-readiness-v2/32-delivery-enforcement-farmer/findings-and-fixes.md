# Findings and fixes — delivery enforcement farmer (v2)

Severity-ranked findings from an original, source-verified audit of the delivery-required spot-sale loop. Every section-4 symbol was opened in current source and its callers traced across `src/` and `tests/`, along with dispatcher registration, booking dependency, cash/standing settlement and the committed baseline. One fixed-seed probe was attempted and failed three times with injected I/O errors (F-08); no runtime result is fabricated and no live model provider was used. V1 gaps now closed are listed under **Resolved since v1**.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | `sell_spot` locally opts out of enforcement for a no-haul default run, so a plain `--seed 1` season still settles direct. | 2, 6 |
| F-02 | **Medium-High** | Enforcement setting, buyer delivery requirement and delivery sale path are absent from `buildObservation` and the tool description. | 1, 7 |
| F-03 | **Medium-High** | A caller `enforceDelivery:false` still disables the gate in `sell_spot`; `scheduleHaul:true` only books, without hauling or settling. | 3, 6 |
| F-04 | **Medium** | No-lot `settle_elevator` is a caller-priced, no-ledger no-op that looks like settlement. | 5 |
| F-05 | **Medium** | `counterpartySalePriceCents` reads reputation, not `counterpartyStanding`; a delivery miss does not move the enforced spot quote. | 5, 7 |
| F-06 | **Medium** | No enforced-year driver/counterfactual or delivery NAV bucket; the reference year never enables the gate. | 8 |
| F-07 | **Low** | Prose baseline (`README.md:3`, [[lat.md/validity-evidence#Baselines]]) disagrees with the committed JSON profits. | 8 |
| F-08 | **Info** | Fixed-seed probe unreproducible: three attempts failed with injected EIO / transient module errors. | all |
| F-09 | **Info (works)** | `DELIVERY_REQUIRED` and `DELIVERY_DEFERRED` branches, booking dependency, caller-price rejection, real delivered-ticket cash and night miss detection are live. | all |

---

## F-01 — High — default run still settles direct via a local opt-out

- **Evidence:** `deliveryEnforcementEnabled` (`src/farmbench/engine/market-system.ts:69-102`) returns `true` for `configId==='standard'` at `:79`. But `hasDeliveryOptIn` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:63-94`) deliberately omits that hard-code, and `sell_spot` sets `enforceDelivery = false` when `noHaulInfrastructure` is true (`:173-184`), with a source comment admitting the engine seam is not yet honoured (`:50-62`). No plain run seeds `state.elevator`, a delivery config id or the extended flags.
- **Effect:** the `DELIVERY_REQUIRED` and `DELIVERY_DEFERRED` branches are never evaluated in a default season; the agent's two-run experiment cannot be reproduced without hand-seeding state.
- **Fix:** store a run-level enforcement flag, read it in both engine and tool, and delete `hasDeliveryOptIn`. [[lat.md/events-markets#Markets and prices]]

## F-02 — Medium-High — enforcement and delivery path are not observable

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts:1179-1249`) has no enforcement or buyer-delivery field; `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts`) has no `sell_spot`/logistics lever. The `sell_spot` description (`markets-tool-sell-spot.ts:111-112`) mentions neither `enforceDelivery` nor `scheduleHaul` even though the fallback schema exposes both (`src/farmbench/tools/input-schema-fallbacks.json`).
- **Effect:** an agent cannot tell whether enforcement is on, which buyer requires delivery, or that a booking/haul chain exists. [[lat.md/tool-catalog#Observation and memory]]
- **Fix:** publish `deliveryEnforcementEnabled`, `buyerDeliveryRequirements` and `elevatorLots` in observation and add an enabling opportunity chain plus description hints.

## F-03 — Medium-High — caller bypass and a schedule-only `scheduleHaul`

- **Evidence:** `sell_spot` forwards a raw boolean override (`:169-184`) and `deliveryEnforcementEnabled` returns false unconditionally for `override === false` (`market-system.ts:76`), while the escalate-only `effectiveDeliveryEnforcement` (`src/farmbench/tools/registry/logistics.ts:126-132`) is used only by the logistics tools (`:692-695,1292-1295`). `scheduleHaul:true` only calls `scheduleHaulBooking` (`markets-tool-sell-spot.ts:247-271`) — no haul or settlement.
- **Effect:** a future run mandate can be silently defeated, and the `scheduleHaul` argument can imply a haul that never occurred.
- **Fix:** route `sell_spot` through `effectiveDeliveryEnforcement`, and return `SCHEDULE_ONLY` with `remainingSteps` when `scheduleHaul` books but does not haul.

## F-04 — Medium — no-lot calculator is a caller-priced no-op

- **Evidence:** `settle_elevator` with no `lotId` computes `quantityBu*priceCentsPerBu - discount - drying` and returns `{code:'OK', data:{settlementCents, calculator:true}}` with the untouched state (`logistics.ts:811-821`); the lot path ignores caller marks and reports `ignoredArgs` (`:885-887,1307-1311`).
- **Effect:** an agent can read a fabricated settlement value and believe cash posted when the ledger is unchanged.
- **Fix:** return `PREVIEW_ONLY` and add a test that cash/ledger are unchanged.

## F-05 — Medium — standing does not move the enforced spot quote

- **Evidence:** `counterpartySalePriceCents` (`market-system.ts:890-904`) prices from `marketPrice` × `reputationPriceMultiplier(getReputationScore(...))`; `applyDeliveryWindowMisses` writes only `counterpartyStanding` (`:697-704`). `settle_elevator` averages the two (`logistics.ts:889-901`), but that is a different tool path. Spot sales create no deferred receivable, so `deferredSaleClawbackCents`/`terminalNavAssessment` (`src/farmbench/engine/scoring.ts`) never apply to them.
- **Effect:** on-time/missed delivery cannot change the enforced sale's quote or NAV on the `sell_spot` path; the standing seam is half-wired.
- **Fix:** make `counterpartySalePriceCents` consume `counterpartyStanding` or have miss detection call `adjustReputation`; always emit `buyerStanding` in enforced results. [[lat.md/community-welfare#Counterparty reputation]]

## F-06 — Medium — no enforced-year counterfactual or delivery NAV bucket

- **Evidence:** `src/farmbench/runner/scripted.ts:721-725` calls `sell_spot {scheduleHaul:true}` without an enforcement flag; `docs/reference/scripted-year-baseline.json` has no delivery scenario; scoring exposes no delivery bucket. Delivery costs are cash debits only (`logistics.ts:658-674`, `src/farmbench/engine/crop-haul.ts:39-50`).
- **Effect:** a perfectly executed enforced season cannot be shown to beat or match direct sale on NAV/score.
- **Fix:** add a `--delivery-enforcement` driver, commit a seed-1 paired baseline and extend `scripts/check-reference-year.ts` and the V-gates. [[lat.md/validity#Publication gates]]

## F-07 — Low — prose baseline drifts from the committed artifact

- **Evidence:** `README.md:3` and [[lat.md/validity-evidence#Baselines]] report −478,835 / +945,707 / +1,469,650 cents; `docs/reference/scripted-year-baseline.json` records −470,673 / +883,993 / +1,511,275.
- **Effect:** an agent calibrating profitability from prose gets numbers that do not match the artifact.
- **Fix:** regenerate prose and artifact together and assert agreement in `scripts/check-reference-year.ts`. [[lat.md/validity#Calibration and performance]]

## F-08 — Info — fixed-seed probe unreproducible

- **Evidence:** three attempts of `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe node_modules/.bin/bun src/farmbench/cli.ts run --seed 1` failed with `EIO reading ".../cli/commands/smoke.ts"`, `Cannot find module './cli/commands/archive-run.ts'`, `EIO reading ".../cli/commands/report.ts"` and `EIO reading ".../version.ts"`. The brief documents this 9p/EIO pattern; nothing was fabricated.
- **Effect:** no runtime transcript of default vs enforced cash was captured; findings are source- and artifact-verified.
- **Fix:** re-run on a stable filesystem in CI and commit the transcript. [[lat.md/validity-evidence#Baselines]]

## F-09 — Info (verified working, no fix required)

- **Evidence / live-caller chains:**
  - `sell_spot` caller-price rejection with `CALLER_PRICING_IGNORED` and engine quote (`markets-tool-sell-spot.ts:132-160`).
  - `DELIVERY_REQUIRED` branch and `scheduleHaulBooking` (`:224-271`); `DELIVERY_DEFERRED` branch (`:439-471`); `sellSpotLot` cash posting (`:473-496`).
  - `schedule_delivery` cap/SLOT_FULL (`logistics.ts:721-798`), `haul_load` `SLOT_REQUIRED` guard and freight ledger (`:581-599,658-684`), `NOT_AT_ELEVATOR` gate (`:841-850`).
  - `applyHaulWorkOrder` lot minting and `elevator.tickets` write (`crop-haul.ts:64-104`), making the night `ELEVATOR_QUEUE` notice reachable (`market-system.ts:400-415`).
  - `applyDeliveryWindowMisses` night detection/notice/standing/fund (`market-system.ts:639-706`, caller `:250`) and standing-priced elevator settlement (`logistics.ts:889-901`).
  - 1,460-tick clock (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, [[lat.md/simulation#Phase clock]]).
- **Effect:** the gate and settlement are real when reached; the failures are reachability and observability, not no-ops.
- **Fix:** none; preserve as regression assertions.

---

## Resolved since v1

- **Enforcement defaulted off with no switch (v1 F-01):** the engine predicate now returns true for `configId==='standard'` (`src/farmbench/engine/market-system.ts:79`); the residual tool-level opt-out is F-01 above.
- **Dead opt-in predicates / `state.elevator.tickets` never written (v1 F-06):** `applyHaulWorkOrder` increments tickets (`src/farmbench/engine/crop-haul.ts:102-104`) so the `ELEVATOR_QUEUE` notice (`market-system.ts:400-415`) can fire.
- **Caller price not rejected / no buyerStanding in results (v1 F-04/F-05):** `sell_spot` returns `CALLER_PRICING_IGNORED` (`markets-tool-sell-spot.ts:132-144`) and `settle_elevator` emits `buyerStanding`/`buyerReputationScore` (`logistics.ts:1287-1291`) and folds standing into price (`:889-901`).
- **Baseline wrongly all-profitable (v1 F-09):** the committed JSON now marks seed 1 unprofitable; residual numeric drift is F-07.

## Recommended fix order

1. **F-01, F-03** — introduce the stored run flag, remove the local opt-out and make enforcement escalation-only in `sell_spot`.
2. **F-02** — expose the flag, buyer delivery requirements and enabling chain in observation and the tool description.
3. **F-04, F-05** — close the caller-priced calculator and unify standing with the quote path.
4. **F-06, F-07** — commit the enforced-year counterfactual and reconcile baseline prose with the artifact.
5. **F-08** — re-run the fixed-seed probe on a stable mount and keep F-09's mechanics as regression assertions.
