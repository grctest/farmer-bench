# Stage 4 — Assisted reproduction

## Intended behavior

`lat.md/livestock-systems.md#Advanced reproduction` states that synchronisation with timed AI and embryo transfer extend the existing `breed` action: `SYNC_PROTOCOLS` publishes ovsynch/presynch/cosynch with cost, interval and efficacy; `scheduleSyncProtocol` books one paid protocol; `advanceReproductionNight` resolves timed AI at Night using `conceptionProbability`; `transferEmbryo` performs a paid seeded donor-to-recipient transfer; `advancedReproductionAlerts` surfaces pending AI. Tools: `schedule_sync_protocol`, `transfer_embryo`, `get_advanced_reproduction_status`.

## What works now

- All three tools are registered with expressible arguments (`src/farmbench/tools/registry/advanced-reproduction.ts:16-107`). `protocolId`, `donorHerdId`, `recipientHerdId` are present in the fallback schemas (`src/farmbench/tools/input-schema-fallbacks.json`), and `herd_id`/`donor_id` aliases normalize at dispatch.
- `scheduleSyncProtocol` is gated on published species, breeding readiness, record cap, one outstanding protocol, and cash; it posts a balanced veterinary/cash entry and stores a `SyncProtocolRecord` with an `aiDay` (`src/farmbench/engine/advanced-reproduction.ts:127-188`). Seed-1 probe: ovsynch booked on H-003 returned `OK { id:'SYNC-H-003-0-1', costCents:32000 }`; a second protocol was `PRECONDITION_FAILED`.
- `advanceReproductionNight` is **live** (post-v2 fix): called from the shared Night pass (`src/farmbench/engine/labor-system.ts:544`, runs on owner-only farms). It resolves due protocols with a seeded `breeding.conception` draw × `conceptionProbability` × protocol efficacy and writes `breeding.status='bred'` on success (`advanced-reproduction.ts:191-256`). Probe: the day-1 protocol was `completed:true, succeeded:true` by day 13 and H-003 became `bred`.
- `transferEmbryo` is paid ($2,500), seeded, species-compatible, and writes the recipient's breeding state plus an `EmbryoTransferRecord` on success (`advanced-reproduction.ts:259-341`). Probe returned `OK { id:'ET-0-1-1', costCents:250000 }` with `succeeded:false` for seed 1.
- `get_advanced_reproduction_status` reports protocols/transfers/pending count; `advancedReproductionAlerts` reach `buildObservation` (`src/farmbench/engine/observe.ts:922`). Probe alert: `"Timed AI due on H-002"`.

## What is broken / missing now

1. **No donor accounting and no genotype transfer** (BG-07). `transferEmbryo` checks the donor's species and uses its id only as a label; it never depletes a donor embryo supply, caps transfers per donor, records a sire/dam for the embryo, or links the recipient's later offspring to the donor's EPDs (`advanced-reproduction.ts:269-341`). The "elite donor" is cosmetic. In the seed-1 probe the donor herd was unchanged after transfer.
2. **Timed AI is not economically better than plain AI** (BG-09). `SYNC_PROTOCOLS` efficacies are 1.05/1.0/1.1, but `conceptionProbability` is called with hardcoded `heatDetection:'synchronized'` (`advanced-reproduction.ts:204-207`) whose factor is `0.95`, below `observed: 1` (`src/farmbench/engine/livestock-ration.ts:391-395`). Net ovsynch conception = `0.68 × 0.95 × 1.05 = 0.678` versus plain observed AI `0.68 × 1 = 0.68`, for $320 versus the $35 standard AI fee (`livestock-ration.ts:398-402`). Only cosynch (`0.711`) edges plain AI, by ~3 points for ~10x the fee.
3. **Protocol `aiDay` can be clamped into the past.** `scheduleSyncProtocol` sets `aiDay: Math.min(365, clock.day + profile.daysToAi)` with the same `yearIndex` (`advanced-reproduction.ts:153-163`). Booking cosynch on day 362 yields `aiDay=365`, which resolves three days later rather than seven; there is no rollover to the next year.
4. **No timed-AI sire selection.** `advanceReproductionNight` uses `semenSku:'standard'` and no `sireId`, so a geneticist cannot book elite semen through the sync path (compare `breed`, which accepts `semenSku`/`sireId` at `registry-livestock-husbandry.ts:345-379`). The sync protocol therefore cannot express the strategy's core selection decision.
5. **Feedlot cannot use sync/ET** (BG-11): `breedable()` excludes `feedlot` (`advanced-reproduction.ts:98-103`).
6. **Transfer success is not reflected in genetics records.** A successful ET sets only `breeding` on the recipient; no `GeneticsRecordState` with a donor-derived `sireId`/`epds` is appended, and in standard runs no offspring ledger row is created at all (BG-05, BG-06).

## Exact fixes

- Add donor-side state to `EmbryoTransferRecord`/herd seam: `donorEmbryosAvailable` (from a `superovulation` action), decrement on success/failure, cap transfers per donor per window, and copy donor `sireId`/`epds` onto the resulting recipient pregnancy so later offspring inherit the selected genetics.
- Raise `HEAT_DETECTION.synchronized` above `observed` (e.g. 1.08) or increase protocol efficacies so timed AI is a genuine, priced advantage; expose `semenSku`/`sireId` on `schedule_sync_protocol` and pass them into `conceptionProbability` and the resulting `breedingInputs`.
- Roll `aiDay` past day 365 into the next year (`aiYearIndex = clock.yearIndex + 1`, `aiDay = overflow`) and have `advanceReproductionNight` compare absolute ordinals (it already does at `:197-202`).
- Map `feedlot -> 'cow'` in `breedable()`.
- On a successful ET, append a genetics record to the recipient/calf with the donor's EPDs and a `sireId`, so embryo transfer produces a visible genetic gain.

## Findings

BG-05, BG-06, BG-07, BG-09, BG-11.
