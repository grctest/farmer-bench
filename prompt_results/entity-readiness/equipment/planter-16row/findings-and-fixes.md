# Findings and fixes - Planter (16-row)

Severity-ranked; all locations from the current tree.

## P16-01 - `clean_implement` is unregistered and the fouling seam is unconsumed

- **Severity:** Medium (shared with the 8-row planter)
- **Location:** `src/farmbench/tools/registry/machinery-logistics.ts` (lines 336-389, 395); `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`
- **What the source claims:** Fouling is read by wear/fuel/emergence settlement and cleared by a paid cleanout.
- **What the source does:** `cleanImplementToolEntry` is not registered and no settlement reads `implementFoulingPct`/`implementCleaningGate`/`foulingWearUpliftPct`.
- **Why it matters:** A documented mechanic is dead; the agent cannot act on residue and it never bites.
- **Exact fix:** Register the tool and consume the gate in `crop-completion.ts`, or delete the seam and its doc claims.
- **Positive regression:** A fouled planter is refused until cleaned.
- **Negative regression:** A cleaned planter plants normally and pays 2,500 c once.

## P16-02 - `no_till_coulter` grants no no-till behaviour

- **Severity:** Medium
- **Location:** `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS` (1126-1133); `src/farmbench/engine/crop-completion.ts` (951)
- **What the prompt claims:** It is a real option that changes field state.
- **What the source does:** It adds only 250 kg weight and price; completion reads only `precision_seed_meter`.
- **Why it matters:** 45,000 c buys extra compaction, the opposite of the option's name, especially with the 4,500 kg T2 implement.
- **Exact fix:** Read `no_till_coulter` in completion to relieve compaction or allow residue planting; or rename it.
- **Positive regression:** Fitted coulter reduces compaction on high-residue fields.
- **Negative regression:** Without it the full uplift applies.

## P16-03 - T2 qualification is a hard reachability prerequisite

- **Severity:** Medium (observation, not a defect)
- **Location:** `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (38-50)
- **What the prompt claims:** The T2 gate admits the agent only when qualified.
- **What the source does:** Requires `operatorQualifiedTiers` or a worker with `equipment_training`; otherwise the 6.5 M c purchase/lease is refused.
- **Why it matters:** An agent that has not certified cannot reach the entity at all; this must be planned before the 21-day lead.
- **Exact fix:** None needed; document the prerequisite in the tool description (it is already implicit).
- **Positive regression:** With `equipment_training`, buy succeeds.
- **Negative regression:** Without it, `TIER_REQUIRED` and no cash moves.

## P16-04 - 21-day lead can exceed the benchmark horizon

- **Severity:** Low
- **Location:** `src/farmbench/tools/registry/machinery.ts` (959-975)
- **What the prompt claims:** Order 21 days ahead.
- **What the source does:** An order after day 344 is refused with `LEAD_TIME_EXCEEDS_HORIZON` rather than delivering next year.
- **Why it matters:** Correct safety behaviour, but it bounds when the entity is reachable.
- **Exact fix:** None (behaviour is correct); document the cutoff.
- **Positive regression:** Day 344 order is accepted.
- **Negative regression:** Day 345 order is refused with no cash debit.

## P16-05 - Cold-season wear multiplier 4 and no 6-night cold cap

- **Severity:** Low (shared)
- **Location:** `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (181); `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (2534-2605)
- **What the prompt claims:** Cold wearFactor 2 vs 0.5; exposure 8%/night and 6 nights/year.
- **What the source does:** Multiplier is 4; the six-night ceiling is absent.
- **Why it matters:** Documentation drift and unbounded cumulative exposure.
- **Exact fix:** Align the constant/prompt; add a six-night stop.
- **Positive regression:** The 7th cold night changes nothing.
- **Negative regression:** Nights 1-6 lose at most 8%.
