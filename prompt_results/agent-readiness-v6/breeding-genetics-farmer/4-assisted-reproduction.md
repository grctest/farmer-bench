# Stage 4 — Assisted reproduction

Gate verdict: **Partially functional** (source-verified). Sync + timed AI are
live end-to-end; embryo transfer charges and stamps but its genetics die
unconsumed, and its deterministic same-day draw makes retries pure waste.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `schedule_sync_protocol herdId protocolId` | advanced-reproduction order 94.9, livestock-only, M/A/E | `scheduleSyncProtocol` | protocol record + vet fee | `advanceReproductionNight` | herd.advancedReproduction.protocols | record id/cost | veterinary/cash 26–38k | tools/registry/advanced-reproduction.ts:18-45; engine/advanced-reproduction.ts:158 | source-verified | Pass w/ notes |
| Timed AI (Night) | labor-system runNightDomainPasses:830 | `advanceReproductionNight` | completes protocol, may set bred | Night ✓ | protocols[].completed/succeeded, herd.breeding | alerts (stage 1) | none at AI time (prepaid) | engine/advanced-reproduction.ts:227-306 | source-verified | Partial |
| `transfer_embryo donorHerdId recipientHerdId` | order 94.91, livestock-only | `transferEmbryo` | transfer record, maybe bred + stamp + forecast row | gestation via breeding.daysBred | transfers[], embryoDonorGenetics | succeeded in record | veterinary/cash 250,000c | advanced-reproduction.ts:47-87; engine:334-448 | source-verified | Partial (High: genetics dead) |

## Trace

- **Protocols:** ovsynch 10d/32,000c/×1.05, presynch 14d/26,000c/×1.0,
  cosynch 7d/38,000c/×1.1 (advanced-reproduction.ts:48–67). Gates: breedable
  species (cow/ewe only, :124–134 — swine/doe excluded), breeding-ready via
  the same flawed age proxy (:93–121, stage 3), cap
  `FOUNDATION_BOUNDS.maxSyncProtocols`, one unfinished protocol at a time
  (:178–180), cash (:181). Id `SYNC-${herdId}-Y${year}-${len+1}` (:184) —
  protocols are never removed, so ids are unique ✓. AI ordinal computed via
  calendar month/day ordinal (:185–196) — cross-year correct.
- **Timed AI Night:** `advanceReproductionNight` called from
  runNightDomainPasses (labor-system.ts:830) ✓ live. Conception =
  `syncProtocolConception` (genetics.ts:886–924) with semen 'standard',
  heat 'synchronized', tMax from AI-day weather; efficacy multiplies
  (:271). **No nitrogen tank input passes from the Night caller** (no
  insemination arg) → conceptionProbability default. Record marked
  completed with `succeeded` = roll result **even when** the herd was bred
  naturally meanwhile and `stillOpen` was false (:282–295) — a "succeeded"
  protocol that never bred anything. Misleading record: Medium.
  Also no sire/semen choice reaches timed AI: schedule tool accepts only
  herdId+protocolId (tool :27–39) — the geneticist cannot pick the sire for
  timed AI at all; sireId in breedingInputs is not read here. The persona's
  core assisted-reproduction decision (which sire) is absent from this tool.
  High for persona fit (capability dead, not broken-state).
- **Embryo transfer:** cost 250,000c, success 0.5 seeded
  (advanced-reproduction.ts:73–76, 369–377). Gates: donor≠recipient,
  both breedable-species-matching, recipient open (:341–360). **No
  recipient age/condition gate** (unlike sync), no donor fertility record,
  no per-day/per-recipient attempt cap. Draw keyed
  (seed,'breeding.conception',day,phase year+donor:recipient,0) — same pair
  same day = same draw: a failed retry same day is guaranteed to fail
  again for another 250,000c (source-derived). Medium/High economics.
- **Donor stamp (dead):** `donorGeneticsStamp` (:309–331) sums EPDs across
  *all* donor-herd records (`epds[trait] += value`, :319–323) — with N
  records the stamp inflates linearly rather than averaging. Stamp written
  to transfer record + `herd.embryoDonorGenetics` (:386–411). Consumer:
  only `writeHerdCalvingGenetics` (livestock-cohorts.ts:1381–1428) reads
  `herd.embryoDonorGenetics` — grep shows **no live caller** of that
  function. Live birth paths: herd-mode `advanceHerdGestation` (head
  counter only) and detail `calveAnimals` (stage 6) — neither reads the
  stamp. **BG-07's claimed fix stamps data into a dead seam.** High.
- **Forecast parturition row:** dueDay clamped to 365 with
  dueYearIndex = current year (:422–441) vs breed path's correct ordinal
  math — forecast row can be ~283 days early in year terms when ET happens
  after day 82. forecastOnly:true so no double-birth, but the due date
  displayed is wrong. Low.
- Duplicate transfer records: id includes global transfer count (:380) —
  unique ✓; retries after failure are allowed (charge each time).

## Gate summary

Exposed ✓ · Reachable ✓ (livestock domain) · Executed ✓ · Effective —
sync breeds herd aggregate; ET breeds but genetics lost; timed-AI sire
choice absent · Observable — succeeded-record misleading · Settled ✓
(prepaid protocol, per-attempt ET) · Repeatable ✓ sync (one unfinished rule)
