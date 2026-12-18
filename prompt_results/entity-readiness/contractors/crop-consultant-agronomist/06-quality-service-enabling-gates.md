# Stage 6 - Quality of service and enabling-tool gates

**Stage verdict: Partially functional.** The brief gate, `crop`-topic scope,
conflict disclosure and the downstream label/PHI/REI gates are all enforced,
and no caller-supplied diagnosis can bypass them. But the "service" itself is
not a diagnosis: the reply never reads the field, so quality is a length
function plus a seeded draw.

Fixed context: seed `agronomist-audit-2026` (reasoning only), ruleset
`realism_v1`, opening `buildStartingState(loadCatalogBundle())`, horizon 365
days / 1,460 ticks. Runtime not re-probed.

## Evidence matrix

| Requirement | Evidence (current source) | Class | Status |
| --- | --- | --- | --- |
| `MIN_BRIEF_CHARS = 12` enforced | `consultation.ts` 105, 412-415 | SV | Pass |
| `crop` topic scope enforced | `SPECIALIST_TOPICS.agronomist = ['crop']` 164; check 386-398 | SV | Pass |
| Out-of-scope topic returns `VALIDATION_ERROR` | 383-398 (unknown topic 383-385; wrong specialist 386-398) | SV | Pass |
| Conflict surfaced before accepting `treat` | tool description line 165; status `conflict` field 234; record `conflictOfInterest` 518; alert field 1439 and message 1492 | SV | Pass |
| Label/PHI/REI and enabling `spray_field` gates still apply | `spray_field` -> `createSprayWorkOrder`; `sprayLegalContextWithBuffer`, `checkStandardSprayBlocks`, `checkZoneSprayBlocks` (`registry-work-orders.ts` 2204-2252); blocking taxonomy in `work-order-label-checks.ts` per `tool-domains.md` line 45 | SV | Pass |
| A caller-supplied diagnosis cannot bypass those gates | consult suggestion is not a spray argument; the spray gate reads the persisted record, and label blocks are independent of it (`field-work-resistance.ts` 220-255 runs before label checks) | SV | Pass |
| Quality is a real function of the brief's content | only `trimmed.length` enters `briefQuality` (497); the brief text is stored but never parsed | SV | Fail (AGR-AUD-01) |
| The service can produce a treatment recommendation | conflict conversion 694-700 makes `treat`/`change_plan` unreachable for `crop` | SV | Fail (AGR-AUD-02) |

## Full trace

| Layer | Detail | Class |
| --- | --- | --- |
| Public tool/action | `manage_consultation action=request`; `spray_field` for the downstream action | SV |
| Exact schema | request alternatives 120-160; spray schema `schemaWithExtraArgs('spray_field','field_work',ZONE_SCOPE_PROPERTIES)` (`field-work.ts` 377-381) | SV |
| Registration/availability | `manage_consultation` M/A/E; `spray_field` M/A/E, domain `field_work` | SV |
| Handler | consult 174-210; spray 382-464 | SV |
| Engine mutation | consult record + fee; spray creates a work order (`createSprayWorkOrder`) | SV |
| Scheduler/Night caller | reply at `finance-system.ts` 184; spray completion by scheduler | SV |
| Persisted state | `ConsultationRecord`; `WorkOrderState` with `effectData.kind='spray_field'` | SV |
| Observation/alert | conflict on consult alert; pest/scouting alerts are separate (`pests.ts` 735-800) | SV |
| Ledger/NAV | fee 15,000c at booking; spray costs at completion | SV |

## Detail

The quality ceiling is `accuracy * briefQuality - bias` before the seeded
term: 0.74 at best for the agronomist, with a ±0.1 draw. The brief's *content*
is never examined - "my corn has rust" and "my corn is fine" of equal length
produce identical quality. The only way quality improves is a longer brief up
to the clamp.

The conflict is disclosed on three surfaces, and the conversion to
`seek_second_opinion` means the agronomist cannot hand the agent a
self-serving `treat` label. That is a real strength of the current design. It
also means the specialist's advertised treatment role is empty (AGR-AUD-02).

## Findings touching this stage

- **AGR-AUD-01 (High)** - quality is length-only and ungrounded.
- **AGR-AUD-02 (High)** - treatment outcomes unreachable.
- **AGR-AUD-09 (Low)** - `treat` names `spray_field` without its scouting
  prerequisite.

## Not re-probed

No spray was booked. The gate order is read from source: scouting -> consult
hold -> resistance -> label rate -> duplicate -> work order creation.
