# Stage 4 - Standstill gate

Question: `saleGateForHerd` - does it block an ineligible cull, or only emit an advisory notice?

Docs read: `lat.md/livestock.md` (Herd detail and withdrawal chain), `lat.md/livestock-systems.md` (Disease and health; Movement, processing, and reportables), `lat.md/community-welfare.md#Animal care`.

## Live caller chain (source-verified)

`src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` (line 1730)
-> `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (line 648)
-> `src/farmbench/tools/livestock/registry-livestock.ts#liveHeadSaleGateBlock` (2640)
-> `sellLivestock` (2833) and `cull_livestock` (`src/farmbench/tools/registry/animal-care.ts`, 1038).

Read-only callers: `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (4178) and `src/farmbench/tools/registry/food-safety-residue-lab.ts` (65).

`livestockSaleGate` adds the checks `saleGateForHerd` does not own: clinical sickness (`isClinicallySick`), arrival standstill (`arrivalStandstill`), disease quarantine (`herdQuarantined`), bought-in quarantine (`quarantineUntilDay`), material-vector episodes, HPAI control zone, deadstock, movement certificate and broiler maturity.

## What works (runtime-probed, seed 1)

- **It blocks.** Probe P2: bought 6 dairy cows, then immediately called `manage_livestock action:sell`, `cull_livestock`, and `manage_livestock action:movement`. All three returned `STANDSTILL_BLOCK` with `daysRemaining: 6`, reason "arrival 0 days ago: standstill blocks the quick sale", `enablingTool: 'manage_livestock action:standstill_status'`. No cash moved.
- Withdrawal is a real gate: group courses and per-animal withdrawal both feed `saleGateForHerd`, and the longest outstanding remainder blocks (`WITHDRAWAL_BLOCKED` / `WITHDRAWAL_ACTIVE` / `COHORT_MIXED_WITHDRAWAL`).
- Scoped sales validate ids: missing/duplicate -> `ANIMAL_NOT_FOUND`; dead -> `DEADSTOCK_NOT_SALEABLE`; inactive -> `ANIMAL_NOT_FOUND`.
- The gate is enforced on *both* public cull outlets before `removeHeadAndValue`/`removeHead`, so standstill is not bypassable by switching tools.

## What is broken or missing for an AI agent

1. **Two read paths call `saleGateForHerd` bare, so their readouts are narrower than the sale gate.** Called without `gateContext` (as `herdDecisionProjection` and the residue lab do) it cannot see arrival standstill; it also never checks clinical sickness or control zones. `lat.md/livestock.md` (line 31) correctly says it is "wrapped by the authoritative livestock sale gate", but the bare callers do not wrap it. The authoritative check is `livestockSaleGate` (`livestock-sale-gate.ts`, line 465).
2. **The certificate prerequisite creates a mandatory paperwork loop that is not visible from the refusal.** After a purchase, `certificateForHerd` (`src/farmbench/engine/livestock-movements.ts`, 439) returns `null` because the purchase movement carries no certificate and `purchaseOnFile.certificateId` is unset (probe P2: `purchaseOnFile: {yearIndex: 0, day: 1}`), so the *first* sale/cull is refused with `CERTIFICATE_REQUIRED` until the agent issues a certificate (source-verified chain). The certificate is itself blocked during the 6-day standstill (probe P2). The refusal's enabling tool is not exercised in the standstill case.
3. **The certificate is a movement row, not a permit.** `issueMovementCertificate` (`livestock-movements.ts`, 258) appends a `transfer` movement of `head` without removing any head; the herd keeps all animals. One certificate then satisfies every later sale (`certificateForHerd` returns the newest), regardless of head sold.
4. **The standstill gate is invisible in the observation for the cull slice.** `herdDecisionProjection` reports arrival standstill days, but the `culls` slice does not carry `standstill`/`withdrawal`, so cull rows look sellable when they are not.
5. Bang-for-buck: a 6-day lock after every purchase is real dead time in a 365-day season (~1.6% of the year), and the only way to spend it is `end_phase`/sleep, each tick ~10.7 s in this environment (probe).

## How to fix

- Either pass `gateContext` in every readout or rename the doc claim: make `livestockSaleGate` the documented authority and `saleGateForHerd` its withdrawal sub-check.
- Issue a purchase certificate at `buyLivestock` (or make `purchaseOnFile` self-certifying for one sale), and attach `certificateId` to the sale movement so a certificate is consumed by the sale.
- Add `standstill`/`withdrawal` fields to each `culls` slice row with the same code the gate would return.
- Add an estimate of the wait to the standstill refusal (`resumeDay`) so the agent can plan the season.

## Evidence

- source-verified: `livestock-cohorts.ts#saleGateForHerd`; `livestock-sale-gate.ts#livestockSaleGate` (516-530 arrival standstill, 531-553 quarantine, 648-666 withdrawal, 687-697 certificate); `registry-livestock.ts#liveHeadSaleGateBlock`; `animal-care.ts` `cull_livestock`; `livestock-movements.ts#certificateForHerd`/`issueMovementCertificate`; `observe-alerts.ts#herdDecisionProjection`.
- runtime-probed (P2, seed 1): immediate sell/cull/certificate after buying 6 dairy cows -> all `STANDSTILL_BLOCK`, `daysRemaining: 6`.
