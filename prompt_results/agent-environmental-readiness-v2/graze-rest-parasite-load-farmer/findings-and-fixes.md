# Findings and fixes - graze-rest parasite-load farmer

Ranked by severity. All findings are `source-verified`; no runtime probe was run. Summary:
Critical 0, High 1, Medium 3, Low 3.

---

## GRL-01 - Nightly rest does not decay parasite load

- **Severity:** High
- **Evidence:** `src/farmbench/engine/grazing.ts#advancePaddocksNight` (lines 379-440),
  called every Night from `src/farmbench/engine/livestock.ts` (line 428), increments
  `restDays` and grows forage but never writes `parasiteLoad`.
  `src/farmbench/engine/grazing.ts#restPaddockGrowth` (lines 322-368) is the only code that
  applies `PARASITE_DECAY_PER_REST_DAY ** days`, and its production callers are the one-time
  7-day rest on vacate (`src/farmbench/tools/registry/housing.ts#restHousingPaddock`,
  lines 211-245) and intercropping cover grazing.
- **Why it matters:** a long rest does not reach the floor the readout promises; after the
  first week the load is frozen. The displayed `daysToClean`
  (`src/farmbench/engine/observe-views.ts#paddockCleanReadout`, lines 740-766) assumes daily
  decay and becomes wrong. The "rest" half of the lens is effectively dead.
- **Exact fix:** in `advancePaddocksNight`, for paddocks not in `occupiedPaddockIds`,
  apply `parasiteLoad = max(PARASITE_CLEAN_FLOOR, parasiteLoad * PARASITE_DECAY_PER_REST_DAY)`
  per rest day; remove the fixed 7-day decay from `restHousingPaddock` (or subtract it from
  the rest clock) so the first week is not double-charged. Export a shared
  `decayParasiteLoad(load, days)` used by both paths and the readout.
- **Positive regression:** a paddock at 0.5 load rested 60 days is at the 0.01 floor.
- **Negative regression:** a paddock occupied by a herd does not decay.

---

## GRL-02 - Load gain uses planned days, not actual grazing

- **Severity:** Medium
- **Evidence:** `src/farmbench/engine/grazing.ts#grazePaddock` line 301 adds
  `PARASITE_GAIN_PER_GRAZE_DAY * demand.days` regardless of `intakeKg`, `head` (0 is
  accepted, lines 249-260) or standing forage.
- **Why it matters:** a zero-head or zero-forage bout still raises load, and a 100-head bout
  adds the same as a 1-head bout; the load is not proportional to the animals actually
  depositing parasites.
- **Exact fix:** scale by realized animal-days, e.g.
  `gain * days * min(1, intakeKg / max(1, demandKg)) * min(1, head / referenceHead)`, or at
  least guard `demand.head > 0 && intakeKg > 0`.
- **Positive regression:** a zero-intake bout adds no load.
- **Negative regression:** a full-intake bout at reference stocking is unchanged.

---

## GRL-03 - Paddock readout has no days-grazed figure

- **Severity:** Medium
- **Evidence:** `PaddockState` (`src/farmbench/engine/grazing.ts`, lines 40-60) has
  `restDays` but no graze-day counter; `grazePaddock` resets `restDays` to 0 (line 297)
  without recording the bout. `paddockCleanReadout` (`observe-views.ts`, lines 740-766)
  publishes rest days only.
- **Why it matters:** the agent cannot see how much of the load came from grazing or how many consecutive graze days a paddock has taken, which is exactly what the stage-1 question asks.
- **Exact fix:** persist `grazeDays` (cumulative or since last rest) on `PaddockState`, increment it in `grazePaddock` by `demand.days`, reset it in `restPaddockGrowth`/nightly rest when rest begins, and publish it in the readout.
- **Positive regression:** two graze days read 2 and the load equals 0.10.
- **Negative regression:** existing saves load with 0 and the load math is unchanged.

---

## GRL-04 - FEC targeting and drench are disconnected from the load that harms the herd

- **Severity:** Medium
- **Evidence:** the FEC test draws `burden` from a seeded RNG scaled by health
  (`src/farmbench/tools/livestock/registry-livestock-parasites.ts`, lines 42-64) and never
  reads `parasiteLoadForHerd(...).fecTargetEpg`; `drenchEfficacy` is driven by that drawn
  value (lines 137-145). Drench raises herd health and stamps a treatment but does not lower
  `paddock.parasiteLoad` (lines 150-190).
- **Why it matters:** an agent can test clean on a hot paddock and skip treatment, or pay for a drench that leaves the source load intact; the decision loop does not connect cause and cure.
- **Exact fix:** derive the FEC burden from the paddock load (plus noise), e.g.
  `fecEpg = round(fecTargetEpg * (0.75 + 0.5 * draw))`, and let a successful drench reduce the
  paddock load by `efficacy * share` (or persist a herd-level burden that decays separately).
- **Positive regression:** a herd on a 0.8-load paddock tests at least 200 epg and is advised to drench.
- **Negative regression:** a herd with no paddock keeps the current draw.

---

## GRL-05 - Realized-loss notice points at a predation tool even when parasites dominate

- **Severity:** Low
- **Evidence:** `src/farmbench/engine/livestock-tick.ts`, lines 917-929: the
  `HERD_ATTRITION` notice's `enablingTool` is always
  `'manage_predation action=install controlId=electric_fence'`, while the message lists the
  parasite loss and suggests a drench.
- **Why it matters:** the structured enabling tool misroutes the agent on a parasite-only loss.
- **Exact fix:** choose the enabling tool from the dominant loss component
  (`manage_livestock action=drench` when parasiteLossCents is largest), and keep both in the message.
- **Positive regression:** a parasite-only loss names the drench tool.
- **Negative regression:** a predation-only loss keeps the fence tool.

---

## GRL-06 - Drench does not reduce pasture load

- **Severity:** Low
- **Evidence:** `src/farmbench/tools/livestock/registry-livestock-parasites.ts` drench
  branch (lines 106-190) mutates herd health, treatments and the programme, but not
  `state.paddocks`.
- **Why it matters:** this is realistic (drench treats animals), but the paddock readout's enabling tool is a drench (stage 1), which sets a false expectation. Combined with the broken rest decay, there is no working way to lower a high load.
- **Exact fix:** either state in the readout that drench does not clear pasture, or add a pasture-management action (e.g. `manage_pasture action=harvest/renovate` or a drench-with-paddock-rest credit) that reduces load with a real cost.
- **Positive regression:** the readout's enabling tool matches the action that actually lowers the load.
- **Negative regression:** herd treatment behavior is unchanged.

---

## GRL-07 - No paired heavy-graze vs rest+drench lens

- **Severity:** Low
- **Evidence:** no runner lens fixes grazing pressure per arm or publishes load/health/value deltas.
- **Why it matters:** the profit stage cannot be measured out of the box, and with GRL-01 the rest arm cannot even be compared fairly.
- **Exact fix:** after GRL-01, add a two-arm grazing lens on one seed (continuous vs rotation plus drench) and publish paddock load, herd health, treatments and NAV deltas.
- **Positive regression:** the rotation arm reports a lower load and higher NAV.
- **Negative regression:** default runs are bit-identical.
