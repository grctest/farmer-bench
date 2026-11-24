# Findings and fixes — identity-preserved / malting-barley contract grower (v4)

Severity-ranked. Every v3 `still-open`, `NEW`, `REGRESSED` or `FIXED`-with-residual finding was re-opened against current source; no runtime probe is claimed ("source-verified, runtime not re-probed" throughout). v3 IDs are retained. **Status is v4 status.**

Severity: **Critical** = crashes a run or makes a core contract action unpayable; **High** = blocks/misleads a competent contract farmer; **Medium** = degraded information/recovery/comparability; **Low** = cosmetic/discoverability. Status: **FIXED** = verified closed by applied post-v3 work; **still-open** = re-confirmed; **NEW**/**REGRESSED** = first raised or re-broken in v4.

---

## F-10 — High — PARTIAL (benchmark) / still-open (driver) — No closed profitable contract year

**Current evidence (partial benchmark half).** `docs/reference/scripted-year-baseline.json:14-44` records seeds 1/2/3 at −478,835 / +945,707 / +1,469,650 cents (seed 1 `profitable: false`, seeds 2–3 `profitable: true`); `scripts/check-reference-year.ts:13,40-55` verifies published profitability flags bidirectionally against recomputed profit (`PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`); `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. A committed `specialty_ip_malting_sale` mechanic scenario has a balanced ledger and +50,000¢ target value flow (`:145-174`). Source/artifact-verified, runtime not re-probed.

**Current evidence (open half).** `src/farmbench/runner/lifecycle-drivers.ts:866-873` still implements `malting_contract_year` as a `runPhaseLoop` calling only `get_field_status` on `F-001`; the scenario floor remains `minTerminalNavRatio: 0.3` (`:337`), which tolerates a 70% NAV loss. No public-tool specialty contract is signed in the driver, so no closed profitable *contract* year is demonstrated.

**Exact fix.** Implement a real public-tool malting loop in the driver (sign → file documents → order refuge seed → plant → guidance-driven N → clean sprayer → harvest → sample → settle → advance past delivery), raise the floor above 1.0, and add a contract-specific three-seed baseline. External fixed-cost/yield calibration remains out of scope.

## N-01 — Medium — still-open (changed symptom) — Isolation gate has no public writer

**Current evidence.** The v3 synthesized default is gone: `src/farmbench/tools/registry/markets-specialty.ts:243-263` now reads only `field?.specialtyIdentity?.isolationDistanceM ?? lot.specialtyIdentity?.isolationDistanceM` and omits `isolationDistanceM` when neither exists. But `specialtyIdentityGates` requires a finite distance whenever the programme's documents include `isolation_record` (`src/farmbench/engine/specialty-contracts.ts:637-646`), and all four IP/malting programmes include that document (`:457-530`). A source search finds no public tool that writes `isolationDistanceM`. Net effect: the gate no longer passes by synthesis, but it now **fails closed** for an otherwise-compliant lot with filed paperwork. Source-verified, runtime not re-probed.

**Exact fix.** Add `record_isolation {fieldId,distanceM,neighbouringCrop}` writing `field.specialtyIdentity.isolationDistanceM` (and a lot-level equivalent where appropriate); keep absence failing closed. Regression: a filed, actually-isolated programme passes; an unfiled one is rejected.

## N-02 — Medium — still-open — Cleanout gate can pass vacuously at 0/0

**Current evidence.** `src/farmbench/tools/registry/markets-specialty.ts:265-269` computes `cleanoutHoursLogged` from `cleanedEquipmentCount`/`preppedBins` and `cleanoutHoursRequired` from `machineIds.size`/`bins.length`; `src/farmbench/engine/specialty-contracts.ts:105-120` returns both as `equipmentCount*2 + bins` and passes when `hoursLogged >= hoursRequired`. For a lot with no machine-linked work orders and no bins, both are 0 and `cleanoutComplete(0,0)` is true. Filing `cleanout_log` paperwork alone books no hours. Source-verified, runtime not re-probed.

**Exact fix.** Require cleanout evidence tied to the lot's plant/harvest machines and prepped bins at `sample_lot`; fail when logged is 0 and required is positive, and replace the 0/0 vacuous pass with an explicit `no_evidence` state.

## N-03 — Medium — still-open — Contract terms and deadlines opaque

**Current evidence.** `src/farmbench/tools/registry/markets-specialty.ts:48-56` still defines `SignedSpecialtyContract` with `deliverySlot: string | null` and no quantified delivery day, tolerance, refuge, cleanout or premium fields; `src/farmbench/engine/observe-alerts.ts:333-359` builds `contract_delivery`/`contract_payment` deadlines only from `state.market.contracts`. Signed specialty contracts still have no dated delivery item until slot reservation at settlement. Source-verified, runtime not re-probed.

**Exact fix.** Extend the contract record with quantified terms and a delivery day; create a `kind:'delivery'` item at signing; include specialty contracts in the observation deadline scan; validate `deliverySlot`.

## Fixed paths preserved (v3 FIXED, re-verified where cheap)

F-01 sprayer clean; F-02/F-03 premium and pass/fail cash; F-04 elevator premium; F-05 `uniqueNoticeId`; F-06 contract signing/filing; F-07 state-derived gates + 50,000c fine (`:396-423`); F-08 lever gating; F-09 guidance/derived germination; F-11 grade-to-cash; F-12 forward deadlines; F-13 lever; F-14 delivery-window misses; F-15 saved-seed licence; F-16 recovery hints; F-17 SKU gate; F-18 refuge.

## Post-commit landed-change scan (v4 follow-up)

Re-checked every still-open finding against the landed lien, automation/power, labor, wildlife, imagery, information, work-order, lot/storage, value-added, spatial, fuel, letters, scoring and core changes. No still-open finding in this scenario is demonstrably closed by those commits; each was re-verified against current `src/...` after the commit.

N-01, N-02 and N-03 were re-read after the commit: no public tool writes `isolationDistanceM`, cleanout still permits a 0/0 vacuous pass (`src/farmbench/engine/specialty-contracts.ts:113-120`), and `SignedSpecialtyContract` still lacks quantified terms. Landed lien guards and letter/scoring changes do not add an isolation action or specialty deadlines to observation.

**Profitability caveat:** seed 1 is unprofitable at −478,835¢ and seeds 2–3 are profitable; `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only sets the published-flag threshold and checks run in both directions (`scripts/check-reference-year.ts:13,40-55`). Any benchmark-level finding is therefore PARTIAL, not FIXED, until a persona-specific band exists.

## v3 findings now closed by applied fixes

- **F-10** (benchmark half only PARTIAL) — seeds 2–3 profitable, seed 1 unprofitable, flags checked bidirectionally; no contract-specific band and the thin driver remains open.
- **N-01** (original symptom) — the synthesized 50 m default is removed; the changed symptom (no writer → fail-closed) is tracked above.
- No other v3 `still-open`/`NEW` contract finding changed status; N-02 and N-03 remain open.

## Recommended fix order

1. N-01 (provide a real isolation action) — it can now block a compliant contract outright.
2. N-02 (require cleanout evidence) and N-03 (quantified dated terms).
3. F-10 driver half — implement the full public-tool loop and raise the floor after calibration.
4. Preserve all FIXED money paths and their regression tests.
