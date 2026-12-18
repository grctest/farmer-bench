# Gate 7 - Recoverable at real cost

**Gate verdict: PASS WITH GAPS** - every failure has a priced recovery, and each paid action is
charged once per claim; two recovery paths do not clear the state they appear to clear.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=feed\|water\|treat\|call_vet\|standstill_status\|depopulate`; `perform_species_chore choreId=check_brooder\|manage_litter\|collect_eggs\|mortality_pickup`; `manage_poultry action=molt\|light`; `dispose_contaminated_eggs`. |
| Registration/availability predicate | Live at day 1. |
| Handler | `feedLivestock`, `waterLivestock`, `treatLivestock`, `callVetLivestock`, `depopulateFollowup`, `performSpeciesChore`. |
| Engine mutation | Feed adds `feedReserveKg`/`feedReserveValueCents`; water adds `waterReserveL`; chores update `speciesDetail`, litter, stamps, health +delta; treatment appends `treatments[]` + `treatmentPrecision[]`; depopulation removes head/value; disposal removes the lot. |
| Scheduler/Night caller | Night passes consume the repaired state (litter decays again, withdrawal counts down, disease days decrement). |
| Persisted state | Before/after: `feedReserveKg`, `waterReserveL`, `litterConditionPct` (+20 capped), `lastBrooderCheckDay`, `lastLitterDay`, `lastEggCollectDay`, `treatments[]`, `healthPct`, `head`, `valueCents`, inventory. |
| Observation/alert | Due/missed chore alerts and `careStatus` reasons clear as stamps move; the sale gate refusal clears when the withdrawal/quarantine clock does. |
| Recovery action and cost | feed = inventory value moved (opening `L-002` is 76,000c / 2,000 kg = 38c/kg; no cash leg); water fill = free, capped at one day's need per call; `check_brooder` 900c, `manage_litter` 1,400c, `collect_eggs` 700c, `mortality_pickup` 1,200c (labor debit / cash credit); forced molt 2,500c; vet visit 8,000c x reputation multiplier; treatment = no medicine cash leg but a withdrawal that blocks sales; depopulation = 50% indemnity in, book value written off. |
| Buyer/disposal gate | Withdrawal/quarantine gates clear only when their persisted clocks complete; contaminated eggs need the once-keyed disposal. |
| Ledger/NAV settlement | Chore/molt/vet post balanced entries; feed value stays inside the NAV inventory bucket (`collectRawSums` adds `feedReserveValueCents` to inventory); depopulation posts indemnity + write-off. |
| Exact source symbol | `performSpeciesChore` (per-phase claim guard `lastChoreId/year/day/phase`), `careTaskClaimedThisTick`, `recordCareTask`, `startForcedMolt`, `callVetLivestock`, `depopulateFollowup`, `disposeContaminatedEggs`, `postOnceKeyedLedgerEntry`. |
| Evidence class | source-verified. |

## What is proven

- Chores are once per phase per chore: a repeat in the same tick returns `PRECONDITION_FAILED`
  before any cash or health change; care tasks are once per tick (and recovery is once per day
  through `careTaskClaimedThisDay`).
- Forced molt charges 2,500 cents once and stamps only the chosen batch; `moltCount` increments
  once.
- Depopulation is proportional: each call removes head and pays indemnity only for that head;
  evasion (unreported movement) zeroes the indemnity. A caller-supplied `indemnityRate` is
  ignored.
- The contaminated-egg disposal is once-keyed per lot (`contaminated-egg-disposal:<lotId>`) and
  removes the lot.
- Feed value is not lost from NAV: the herd reserve value is counted in the same inventory
  bucket as the lot it came from.

## What is not proven / gaps

- **`call_vet` does not clear clinical sickness.** `callVetLivestock` clears the disease and adds
  10 health, but the persisted `clinicalSick` flag is cleared only by `deriveClinicalSick` with
  `recoveryComplete`, which requires a treatment course. A herd that recovers naturally or is
  vet-cleared can stay `CLINICAL_SICK` (unsellable) until an antibiotic course is recorded and
  its withdrawal elapses. FB-LY-10 (Medium).
- **Brooder chore is a net harm on mature flocks**: `check_brooder` records
  `max(20, 33 - min(10, daysSinceBirth))`, i.e. 23 C at 126 days, below the 24 C minimum, so the
  next Nights debit 1 health each (up to 7) against the +1 the chore paid for. FB-LY-02 (Medium).
- Treatment has no medicine cost; its real cost is the withdrawal (blocked sales), which is
  economic but not a cash posting.
