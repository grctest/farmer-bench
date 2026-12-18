# Gate 6 - Observable and actionable

**Verdict: Partially functional.**

The agent can see due chores, yard deficits, predation band, measured protection and carcass
deadlines. It cannot see a stale or dead guardian assignment, does not get guardian-dog
disposition or bite risk from any live caller, and `get_herd_status` omits the yard/walk state.

## Trace tuple

- **Tool/schema**: `get_herd_status`, `get_observation`, `get_owner_status`,
  `get_species_status`, `manage_predation action=risk|status`.
- **Availability**: `get_herd_status` phase `*`; `manage_predation` `M/A/E`; `get_species_status`
  phase `*`.
- **Handler**: `src/farmbench/tools/registry/foundation.ts#herdStatus`;
  `src/farmbench/tools/registry/predation.ts#predationToolEntries`;
  `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`;
  `src/farmbench/tools/registry/observe.ts` (`get_owner_status`).
- **Engine**: `species-husbandry.ts#speciesChoreAlerts`; `predation.ts#predationAlerts`,
  `#predationRiskView`, `#predationRiskBand`, `#predationProtectionEffect`,
  `#predationRecoveryPath`; `wellbeing-system.ts#ownerStatusPayload`,
  `#guardianDogDisposition`, `#guardianDogBiteProbability`, `#guardianDogLiabilityCents`.
- **Scheduler/Night caller**: alerts are rebuilt per observation and per read; the Night writers
  are the same paths in gate 2.
- **Persisted state**: read-only over the state in gate 2.
- **Observation/alert**: table below.
- **Recovery action**: `enablingTool`/`requires` on each alert.
- **Buyer/disposal gate**: gate 8.
- **Ledger/NAV**: none - reads do not post.
- **Evidence class**: source-verified.

## Observation surface

| Signal | Where | Names cause? | Names ids? | Names deadline? | Names enabling tool? |
|---|---|---|---|---|---|
| Neglected herd (feed/water/bedding/vet) | `speciesChoreAlerts`/`careStatus` | Yes (`neglected: restore feed and water`) | Herd id | No | `manage_livestock action=feed` |
| Working-dog yard/assignment missing | `speciesChoreAlerts` working_dog branch | Yes (missing `secured yard`, `shade/shelter`, `water`, `guardian assignment`) | Herd id | No | `perform_species_chore choreId=repair_yard` or `manage_predation action=assign_guardian` |
| Chore due / missed | `speciesChoreAlerts` per `SPECIES_CHORES` | Yes (`${label} due/missed`) | Herd id | `dueDay` | `perform_species_chore`/`register_species_detail` |
| Bedding low / pests high / hygiene overdue | `predationAlerts` | Yes | Herd id | No | `manage_predation action=hygiene` |
| Carcasses undisposed | `predationAlerts` + `deadStockDisposalGate` | Yes | Herd id | `deadlineHoursRemaining` | `manage_predation` |
| Kill / injury event | `predationAlerts` | Yes (`predatorId`, kind) | Event and herd id | No | `manage_predation action=install...`, `manage_livestock action=treat` |
| Risk band / protection / recovery codes | `predationRiskView` -> herd observation | Band and measured avoided risk | Herd id | days-to-peak (buggy after peak) | Recovery step codes carry tools |
| Guardian walk efficacy | `predationRiskView.guardianWalkEfficacyPct` | Number only | Herd id | No | None attached |
| Stale/dead assignment | **none** | - | - | - | - |
| Dog disposition / bite probability / liability | `ownerStatusPayload` accepts them, **no caller passes guardian dog data** | - | - | - | - |
| Bite liability notice | `GUARDIAN_LIABILITY` notice in `advanceHerdIncidentsNight` | Would name herd and cents | Herd id | No | None - and unreachable |

## Actionability checks

- Every alert that fires carries an enabling tool that resolves to a registered name at runtime
  (`enabling-tool-integrity` install gate). **Met** for the firing alerts.
- The yard alert recommends `repair_yard` whenever any of secured/sheltered/**water** is
  missing (`needsYardWork`), so a water-only deficit points at `repair_yard` instead of
  `water_yard`. **Gap**.
- After a walk with no registered predation seam the alert still says `assign_guardian`, which
  will reject `GUARDIAN_WALK_STALE`.
- A dead guardian is disclosed as zero efficacy on the risk card but raises no notice or alert.
  **Gap** (`GD-NO-STALE-GUARD-ALERT`).
- `get_herd_status` publishes `care` (neglect/reasons) but not `yardSiting`, walk freshness or
  guardian links. **Gap** (`GD-READOUT-DEAD`).
- No read path discloses the pending dead-stock deadline except `predationAlerts` (only for
  herds with a predation seam) and `manage_predation action=status`.

## Evidence

Source-verified: `species-husbandry.ts` lines 666-774; `predation.ts` lines 640-693,
1076-1177; `observe-views.ts` lines 4088, 4288-4298, 5054, 5066; `foundation.ts#herdStatus`
lines 304-609; `wellbeing-system.ts` lines 388-451, with every caller in
`engine/observe.ts` (4651), `tools/registry/observe.ts` (1514, 1707) and
`tools/registry/scheduler.ts` (331) passing only `wellbeing`.
