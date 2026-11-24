# Findings and fixes — Advanced-Reproduction Farmer (v4)

All v3 findings were re-verified against current source. **One fix landed (AR-01); nine findings remain still-open.** The eight post-v2 F-items remain FIXED. No finding is NEW or REGRESSED. AR-01 was confirmed by a fixed-seed probe and AR-04 by a second probe; other items are source-verified, runtime not re-probed.

## Findings at a glance

| ID | Severity | Status | Evidence |
|---|---|---|---|
| AR-01 | Critical | FIXED (probe-confirmed) | `src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate:843-852`; `registry-livestock-sales.ts:1090-1095,1200-1213`; `advanced-reproduction.ts:68-95` |
| AR-02 | High | still-open | `src/farmbench/engine/livestock-ration.ts:384-402`; `advanced-reproduction.ts:22-41,204-221` |
| AR-03 | High | still-open | `src/farmbench/engine/advanced-reproduction.ts:258-341`; `livestock-cohorts.ts:1149` |
| AR-04 | Medium | still-open (probe-confirmed) | `src/farmbench/engine/advanced-reproduction.ts:23-55`; `tools/registry/advanced-reproduction.ts:27-43` |
| AR-05 | Medium | still-open | `src/farmbench/engine/advanced-reproduction.ts:161`; `invariants-extra.ts:454-476` |
| AR-06 | Medium | still-open | `src/farmbench/engine/advanced-reproduction.ts:212,127-132` |
| AR-07 | Medium | still-open | `src/farmbench/engine/livestock-genetics.ts:154,193`; `livestock-cohorts.ts:881,1149` |
| AR-08 | Medium | still-open | `src/farmbench/engine/livestock-breeding.ts:256-266`; baseline JSON |
| AR-09 | Low | still-open | `src/farmbench/engine/advanced-reproduction.ts:343-370`; `observe-views.ts:1771` |
| AR-10 | Low | still-open | `src/farmbench/engine/advanced-reproduction.ts:99-103`; `livestock-breeding.ts:270-286` |

## AR-01 — Critical — FIXED (probe-confirmed) — No sustainable breedable herd

**Prior v3 finding.** `buy_livestock adult:true` wrote a negative `bornYearIndex` and crashed on the next phase advance; a no-age purchase was breedable only on day 1.

**Current evidence.** `src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate:843-852` clamps `bornYearIndex = Math.max(0, Math.floor(ordinal/365))` and `bornDay` into 1..365; `src/farmbench/tools/livestock/registry-livestock-sales.ts:1200-1213` uses it and `:1090-1095` sets `daysSinceBirth >= 450` for `adult:true`. `src/farmbench/engine/advanced-reproduction.ts#isBreedingReady:68-95` reads `herd.daysSinceBirth ?? window.minAgeDays` (`:75`), so an adult purchase is breedable and stays so as age advances. Probe: `buy_livestock adult:true` → `OK` (`H-002`), `end_phase` → `OK`, `schedule_sync_protocol` on H-002 → `OK`.

**Fix.** None needed; this is the V3-remediation birth-year fix. Residual scope: `aiDay` rollover (AR-05) and late-booking economics are separate findings.

## AR-02 — High — still-open — Timed AI not economically better than plain AI

**Evidence.** `src/farmbench/engine/livestock-ration.ts:384-402` sets `HEAT_DETECTION.synchronized=0.95 < observed=1.0`; net ovsynch `0.68×0.95×1.05 ≈ 0.678` is below plain observed AI `0.68` at 32000c vs 3500c (`advanced-reproduction.ts:22-41`). The RNG draw ignores `protocolId` (`:204-221`).

**Fix.** Raise synchronized detection or protocol efficacies so timed AI has a priced edge; include `protocolId` in the phase coordinate; add an expected-conception-per-dollar test.

## AR-03 — High — still-open — ET has no donor accounting or genotype link

**Evidence.** `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo:258-341` maps only `recipientHerdId` (`:313-338`); no donor mutation, embryo supply, cap, sire/dam, or EPD; `src/farmbench/engine/livestock-cohorts.ts:1149` hardcodes newborn inbreeding `0`.

**Fix.** Add a donor embryo-supply seam with `superovulate_donor`, decrement/cap per donor, extend the record and pregnancy with `sireId`/`damId`/`epds`/`inbreedingCoefficient`, copy to offspring at calving, and bound donor participation in `invariants-extra.ts:454-476`.

## AR-04 — Medium — still-open (probe-confirmed) — `cosynch` name mismatch

**Evidence.** Probe: `protocolId:'cosynch'` → `UNKNOWN_PRODUCT`; `'co_synch'` → `OK`. Only `co_synch` is in `SYNC_PROTOCOLS` (`advanced-reproduction.ts:23-45`, `isSyncProtocolId:55`) and the tool schema (`tools/registry/advanced-reproduction.ts:27-43`).

**Fix.** Add a `cosynch` alias in `SYNC_PROTOCOLS`/`isSyncProtocolId` (or normalize in the tool); update the `lat.md/livestock-systems.md#Advanced reproduction` link text.

## AR-05 — Medium — still-open — `aiDay` clamped to 365

**Evidence.** `src/farmbench/engine/advanced-reproduction.ts:161`: `aiDay: Math.min(365, clock.day + profile.daysToAi)` with the same `yearIndex`; `src/farmbench/engine/state/invariants-extra.ts:454-476` requires `1 <= aiDay <= 365`. `advanceReproductionNight` already compares absolute ordinals at `:202-203`.

**Fix.** Store an absolute due ordinal with `aiYearIndex` rollover; relax the invariant to validate rolled year/day; apply lower efficacy or expiry to compressed intervals.

## AR-06 — Medium — still-open — No sire/semen selection on sync path

**Evidence.** `src/farmbench/engine/advanced-reproduction.ts:212` hardcodes `semenSku:'standard'`; `scheduleSyncProtocol:127-132` accepts only herd/protocol. Compare `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:345-379` for the natural-service path.

**Fix.** Add `semenSku`/`sireId` to the tool schema, `scheduleSyncProtocol` signature, and `SyncProtocolRecord`, and pass them into `conceptionProbability` and the genetics record.

## AR-07 — Medium — still-open — Genetics disconnected from assisted conception

**Evidence.** `src/farmbench/engine/livestock-genetics.ts#selectMatings:154`, `#inbreedingCoefficient:193` are live only for `mating_plan`/`get_genetics`; `pedigreeInbreedingPct` (`livestock-cohorts.ts:881`) has no live caller; newborn inbreeding hardcoded `0` (`:1149`); ET carries no EPD.

**Fix.** Call `pedigreeInbreedingPct`/`geneticsStatusForHerd` when writing assisted calves; populate EPDs from sire/donor; feed an EPD/inbreeding term into valuation.

## AR-08 — Medium — still-open — 365-day year does not reward assistance

**Evidence.** v3's seed-1 probe (no-op vs reproduction NAV differing only by the 32000c fee) was not re-run. Structural causes remain: head-only calving (`livestock-breeding.ts:256-266`), AR-05/AR-02/AR-03/AR-07, and no feed-maintained reference. `docs/reference/scripted-year-baseline.json` seed 1 remains unprofitable.

**Fix.** Price offspring at calving, add timing economics, make timed AI priced, propagate genetics, fix herd availability (AR-01 done), and publish a reviewed baseline.

## AR-09 — Low — still-open — Pending-AI alerts informational only

**Evidence.** `src/farmbench/engine/advanced-reproduction.ts#advancedReproductionAlerts:343-370` merged in `src/farmbench/engine/observe-views.ts:1771` still lacks `enablingTool`, structured due date, `protocolId`, and terminal `expired` states.

**Fix.** Add those fields and terminal states; emit ET/calving settlement alerts.

## AR-10 — Low — still-open — Species coverage gaps

**Evidence.** `src/farmbench/engine/advanced-reproduction.ts#breedable:99-103` still excludes `feedlot`; the `doe` branch is unreachable because the catalog has no `goat`/`doe` id; `src/farmbench/engine/livestock-breeding.ts:270-286` maps `feedlot -> cow` elsewhere.

**Fix.** Map `feedlot -> 'cow'` in `breedable()`; align catalog ids with the seam or remove the unreachable branch.

## v3 findings now closed by applied fixes

- **AR-01 FIXED (probe-confirmed)** — V3-remediation `purchaseBirthDate` clamp; adult purchase + phase advance + protocol booking all succeed.
- **F-01…F-08 remain FIXED** — Night-pass wiring, observation alert wiring, tool registration with expressible args, balanced fee posting with ledger-derived cash, assisted-`bred`→calving, `breeding.conception` stream, record caps, and one-outstanding-protocol gate all verified present in current source.

No other v3 finding was closed. The V3 findings remediation pass also covered fraction-kg lots, plan amendments, auction fees, `bin_entry`, duplicate notice ids, winterisation, spray residues, and VRI/ET/frost/protected-crop/FSA-tax-lender/crew/value-added wiring — none touch protocol economics, ET donor accounting, the `cosynch` alias, `aiDay` rollover, semen selection, genetics propagation, alert actionability, or species coverage.

## Verification limits

Two fixed-seed probes confirmed AR-01 and AR-04. All other findings are **source-verified, runtime not re-probed**; the 365-day seed-1 NAV comparison was not re-run. No live model provider was used.
