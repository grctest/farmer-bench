# Findings and fixes — Colostrum-and-Neonatal Farmer (v4)

All v3 findings were re-verified against current source. **Four findings are fully FIXED (CN-01, CN-03, CN-08, CN-12), one is FIXED-with-residual (CN-02), and seven remain still-open.** The five post-v2 FX items remain FIXED. No finding is NEW or REGRESSED. All statuses are source-verified, runtime not re-probed (no dedicated neonatal probe was run in v4).

## Findings at a glance

| ID | Severity | Status | Evidence |
|---|---|---|---|
| CN-01 | Critical | FIXED | `src/farmbench/engine/livestock-nutrition.ts:327-339`; `livestock-tick.ts:945-949,1034`; `livestock-reserves.ts:41-43,246` |
| CN-02 | Critical | FIXED (residual) | neonate mortality wired; no `weanedHead`/`calvesWeaned` anywhere in state |
| CN-03 | High | FIXED | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:759-776` |
| CN-04 | High | still-open | `src/farmbench/engine/livestock-husbandry.ts:447`; `livestock-tick.ts:596-597` |
| CN-05 | High | still-open | `src/farmbench/tools/livestock/registry-livestock-followups.ts#deficienciesFollowup`; no `assess_mineral_status` tool |
| CN-06 | High | still-open | `src/farmbench/engine/observe-alerts.ts:780-807` (no window alert) |
| CN-07 | Medium | still-open | `src/farmbench/tools/livestock/registry-livestock-followups.ts:726-779` |
| CN-08 | Medium | FIXED | `src/farmbench/engine/livestock-nutrition.ts:301,322,395-396` |
| CN-09 | Medium | still-open | `registry-livestock-followups.ts:541-546`; no `assess_copper_risk` tool |
| CN-10 | Medium | still-open | `src/farmbench/engine/care.ts:63,90`; no observation withdrawal alert |
| CN-11 | Medium | still-open (external) | `docs/reference/scripted-year-baseline.json`; no scorer colostrum field |
| CN-12 | Low | FIXED | `src/farmbench/engine/livestock-tick.ts:1201-1203` |

## CN-01 — Critical — FIXED — Colostrum now has a survival effect

**Prior v3 finding.** `calvesFed`/`calvesMissed` were written but never read by mortality or weaning; fed and missed runs ended identically.

**Current evidence.** `src/farmbench/engine/livestock-nutrition.ts#colostrumMortalityInputs:327-339` returns `neonatalCover = calvesFed/newborns` and `newbornShare = min(1, newborns/max(1, head))` when the window is open. `src/farmbench/engine/livestock-tick.ts:945-949` computes `neonatalMortality = newbornShare * (1 - neonatalCover) * 0.02` and includes it in the herd mortality sum at `:1034`. `src/farmbench/engine/livestock-reserves.ts#dailyMortality` accepts `neonatalCover`/`newbornShare` (`:41-43,202`) and pushes a `colostrum missed` cause (`:243-246`).

**Fix.** None needed; preserve the threading from `colostrumStatus` through the tick into `dailyMortality`.

## CN-02 — Critical — FIXED (residual) — Neonate mortality wired; weaned-head accounting absent

**Fixed part.** There is now a neonate-specific mortality term (CN-01 evidence), so neonatal care changes survival.

**Residual.** `HerdState` still has no `weanedHead`/`calvesWeaned` field or weaning-day stamp; births add generic `head` (`src/farmbench/engine/livestock-breeding.ts:256-266`); no weaned-head product or NAV line exists (repository search). Surviving saleable head still cannot be attributed to neonatal care.

**Fix (residual).** Add `newborns`/`calvesFed`/`calvesMissed`/`calvesWeaned` and a weaning-day stamp to `HerdState`, settle the transition from `daysSinceBirth` in the tick, price weaned calves/lambs in `sellLivestockProduct`/`process_livestock`, and add a NAV line; update `invariants-livestock` bounds.

## CN-03 — High — FIXED — Assisted births seed a colostrum reserve

**Current evidence.** `assistBirthLivestock` now passes `COLOSTRUM_LITRES_PER_CALF` into `recordHerdBirth` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:759-776`); the default-0 reserve path is no longer taken. **Fix:** none needed.

## CN-04 — High — still-open — Dystocia risk unreachable for this persona

**Evidence.** `src/farmbench/engine/livestock-husbandry.ts:447` still requires `herd.breedingInputs?.sireBirthWeightKg`; the tick gates the call identically (`livestock-tick.ts:596-597`). A bought-bred herd has no sire weight. `observe-alerts.ts:907` has a generic days-to-calving alert without risk or enabling tool.

**Fix.** Compute a dam-side baseline risk from `avgWeightKg`/`conditionScore`/`healthPct`/age when no sire weight exists; add a `calving-risk` alert with `requires:'assist_birth'`; keep sire weight as an aggravator.

## CN-05 — High — still-open — Mineral deficiencies caller-invented

**Evidence.** `src/farmbench/tools/livestock/registry-livestock-followups.ts#deficienciesFollowup` still writes any non-empty string array verbatim; no `assess_mineral_status` tool exists; no deficiency alert in `observe-alerts.ts`. The new `deficiencySeverity` reader in the tick (`livestock-tick.ts:942-944`) consumes the flags but does not derive them.

**Fix.** Add a derived `assess_mineral_status` tool using ration/feed/BCS truth; mark caller labels `observed`; add a deficiency alert with `requires:'supplement_minerals'`.

## CN-06 — High — still-open — No colostrum-window alert

**Evidence.** `src/farmbench/engine/observe-alerts.ts:780-807` uses `herd.colostrum?.newborns` only for a cold-wet newborn alert; `colostrumStatus.windowOpen` is not read by any alert. The 1-day window (`livestock-nutrition.ts:26`) can still close unnoticed.

**Fix.** Add `colostrumAlerts` to the observation using `colostrumStatus`, with `requires:'give_colostrum'` and the reserve/newborn counts.

## CN-07 — Medium — still-open — Colostrum free

**Evidence.** `src/farmbench/tools/livestock/registry-livestock-followups.ts:726-779` posts no ledger entry and consumes no inventory; `giveColostrum` is a pure state transform.

**Fix.** Post a balanced per-litre entry (or consume a purchased `colostrum-replacer` lot) and return `costCents`.

## CN-08 — Medium — FIXED — Newborn count exposed, missed count clamped

**Current evidence.** `ColostrumStatus` now includes `newborns` (`livestock-nutrition.ts:301,322`), `recordHerdBirth` persists it (`:357-358`), and `giveColostrum` clamps fed/missed to `newborns` (`:395-396,415-416`); `get_herd_status` surfaces it (`foundation.ts:227,255`; `observe-views.ts:1390`).

**Fix.** None needed.

## CN-09 — Medium — still-open — Copper assessment commit-then-report

**Evidence.** `assessCopperPoisoning` is only called inside committing `mineralsFollowup` (`registry-livestock-followups.ts:541-546`); no `assess_copper_risk` tool; constants still PROVISIONAL (`livestock-nutrition.ts:61-74`).

**Fix.** Expose a read-only `assess_copper_risk` tool; document dry-run; add a low-dose band and source the constants.

## CN-10 — Medium — still-open — Withdrawal gating undisclosed in observation

**Evidence.** Sale/collect enforce `WITHDRAWAL_BLOCKED`; a `health-withdrawal` care duty exists (`src/farmbench/engine/care.ts:63,90`), but `observe-alerts.ts`/`observe-views.ts` do not list active treatments with `withdrawalTicksRemaining` and blocked products.

**Fix.** Add a withdrawal alert with remaining ticks and blocked products, with `collect`/`process_livestock` as enabling tools.

## CN-11 — Medium — still-open (external) — No profitability floor

**Evidence.** `docs/reference/scripted-year-baseline.json` seed 1 `profitCents:-478835`, `profitable:false`; no scorer field reads colostrum/mineral state; fixed-cost/yield calibration open per `lat.md/agent-readiness.md#Final remediation pass`.

**Fix.** Land CN-02's weaned-head pricing first, then publish a reviewed floor and calibration. Do not invent constants.

## CN-12 — Low — FIXED — Stillbirth no longer banks a reserve

**Current evidence.** Night calving passes `dystocia?.calfLost === true ? 0 : birthGain * COLOSTRUM_LITRES_PER_CALF` to `recordHerdBirth` (`src/farmbench/engine/livestock-tick.ts:1198-1204`) and appends a `death` movement for the lost calf (`:1205-1214`). **Fix:** none needed.

## v3 findings now closed by applied fixes

- **CN-01 FIXED** — colostrum fed/missed now drives a live neonatal mortality term.
- **CN-02 FIXED (residual)** — neonate mortality path added; weaned-head accounting still open (tracked as the residual above).
- **CN-03 FIXED** — assisted births seed a feedable colostrum reserve.
- **CN-08 FIXED** — newborn count exposed and missed count clamped.
- **CN-12 FIXED** — stillbirth passes 0 reserve.
- **FX-01…FX-05 remain FIXED** — Night calving reserve, `give_colostrum` tool wiring, committable copper toxicity, in-year gestation/birth, and parturition observation all verified still present in current source.

The V3 findings remediation pass (CHANGELOG.md; `lat.md/agent-readiness.md#V3 findings remediation`) did not address dystocia observability, mineral diagnosis, colostrum cost, copper read-only risk, withdrawal alerts, or weaned-head economics — those remain still-open.

## Verification limits

No fixed-seed neonatal probe was re-run in v4; all statuses are **source-verified, runtime not re-probed**. Catalog-constant and baseline claims are verified from source/files. No live model provider was used.
