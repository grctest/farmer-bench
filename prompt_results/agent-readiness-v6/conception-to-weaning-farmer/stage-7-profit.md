# Stage 7 — Profit

**Verdict:** **Not verifiable.** The technical chain is implemented, but the persona's economic result cannot be established from current source: calving does not add book value and NAV returns raw value for bought herds (CW-H1); a caller can buy near-term bred stock at catalog price and bypass conception entirely (CW-H2); colostrum is free at the cash layer (CW-M2); and there is no fixed-seed calf-crop reference driver. The only committed 365-day reference is a mixed scripted farm, unprofitable on all three published seeds. **No runtime 365-day dispatcher run was authorized or performed**, so no seed-1 profitability claim is made.

**Evidence frame:** seed `1`; `realism_v1`; `individual`; layer-only opening; 365-day / 1,460-tick horizon; no probe.

## Managed vs neglected — source-derived comparison inputs

| Lever | Managed path | Neglected path | Source |
|---|---|---|---|
| Service fee | AI 1,500/3,500/6,000¢ by semen tier; natural free; sync 26,000–38,000¢ | none | `livestock-ration.ts#SEMEN_FEES_CENTS`, `advanced-reproduction.ts#SYNC_PROTOCOLS` |
| Conception | seeded `conceptionProbability` × heat/tank/THI | same authority; no skill advantage | `livestock-ration.ts#conceptionProbability` |
| Gestation loss | `gestationLossProbability` 0.01 baseline, up to 0.25 when thin/sick/diseased/hot | higher when condition/health drift | `livestock-breeding.ts#gestationLossProbability` |
| Dystocia | `assist_birth` jack/vet/section with fees; skill from worker | Night `dystociaAtCalving` can lose calf/dam | `registry-livestock-husbandry.ts#assistBirthLivestock`, `livestock-husbandry.ts#dystociaAtCalving` |
| Neonatal survival | colostrum within 2 days raises `neonatalCover`; minerals, shelter, copper-free sheep mineral | `colostrumMortalityInputs` + `dailyMortality` raise loss | `livestock-nutrition.ts`, `livestock-tick-helpers.ts#settleMortality` |
| Calf value | **head +1, valueCents unchanged** | no calf | `advanceHerdGestation:328`, `livestock-tick.ts:1829` |
| Wean/sale | `weanedHeadPremiumCents` + catalog sale | none | `livestock-growth.ts#weanedHeadPremiumCents`, `registry-livestock-sales.ts` |

## NAV and terminal settlement

| Gate | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Scoring | `scoreFarmRun` returns both holding and forced-liquidation bases; `computeNav` sums raw `herd.valueCents`; `environmentalQualityBreakdown` adds `livestockNavValueCents(herd, openingHerd) - herd.valueCents`. | `engine/scoring.ts#scoreFarmRun`, `#navAssetTotalCents` (798), `#environmentalQualityBreakdown` (670–678) | source-verified |
| Herd authority | `livestockNavValueCents` caps head ratio 1.5× and health/condition 1.2×, but **returns raw `herd.valueCents` when no opening herd with that id exists**; the only opening herd is layer-only `H-001`. | `engine/zone-observability.ts#livestockNavValueCents` (321–362) | source-verified |
| Weaned NAV | `weanedHerdNavCents` = book value + premium on `liveWeanedHead` (capped at current head); premium released proportionally on sale. | `livestock-value.ts#weanedHerdNavCents`, `#weanedPremiumCentsFromLot` | source-verified |
| Forced basis | `forcedLiquidationNav` applies `FORCED_LIQUIDATION_HAIRCUTS`; `terminalSettlementPayout` posts only on forced basis via `season/attempt.ts#terminalSettlementPosting`. | `engine/scoring.ts`, `season/attempt.ts` | source-verified |
| Invariants | `assertStateInvariants` (night close + snapshot reads) checks ledger cash ↔ `finance.cashCents`, unique ids, bounds; `assertLivestock` bounds herd/newborn/copperm seams; `assertLedgerBalanced` every state check. | `state/invariants.ts` (162, 1234), `state/invariants-livestock.ts` | source-verified |
| Second cycle | Reopen → rebreed works in `breedLivestock` and Night `advanceHerdGestation`; `rebreedingStatus` enforces voluntary wait; dairy dry-off/`shouldDryOff` handled. | `livestock-breeding.ts`, `livestock-dairy` paths | source-verified |
| Year boundary | Split in `breed` `dueOrdinal`/`dueYearIndex`, sync `aiYearIndex`/`aiDay`, `forecastOnly` rows and `calvingDue` are rolled; `resetColostrumForYear` clears newborn cover; **only `calvingDate` is unrolled (CW-L3)**. | `breedLivestock` (566–580), `advanced-reproduction.ts` (189–203), `livestock-nutrition.ts#resetColostrumForYear` | source-verified |
| Committed economics | `docs/reference/scripted-year-baseline.json` holds 3 attempts, all `profitable:false` (**committed-artifact**); no `wean`/`calf`/`breed` driver in `runner/lifecycle-drivers.ts`, and `scenario-library.ts#S-O8` is dairy/apiary, not calf-crop. | `runner/scenario-library.ts` (440–445), `runner/scripted.ts` | committed-artifact + source-verified |

## Why profitability is not verifiable

1. **No value settlement on the output.** Extra live head from calving never increases `herd.valueCents`, and the bought herd has no opening baseline for the NAV rescale. The economic object the persona creates is invisible to the score (CW-H1).
2. **The chain can be bypassed.** `buy_livestock` accepts unbounded caller `daysBred` at the same catalog price, so a near-term bred cow calves on the next Night with no service fee, conception roll or gestation management (CW-H2).
3. **A key intervention is unpriced.** Colostrum feeding consumes a reserve stamped for free at birth and posts no ledger entry (CW-M2), so managed-vs-neglected deltas overstate the intervention's value.
4. **No persona-specific evidence.** There is no fixed-seed calf-crop driver/band or committed profitable reference; the only committed reference is unprofitable on all three seeds.
5. **No runtime probe.** Per the operator constraint, no fixed-seed dispatcher run was performed; source arithmetic can show an impossibility or a missing settlement, but cannot prove a 365-day run reaches a profitable terminal state.

## Gate result

Exposed **FAIL** (see CW-C1) · Reachable **PASS** · Executed **PASS** (engine level) · Effective **PARTIAL** (biology yes, value no) · Observable **PASS** · Settled **FAIL** · Repeatable **NOT VERIFIABLE** · Economic viability **NOT ESTABLISHED**.
