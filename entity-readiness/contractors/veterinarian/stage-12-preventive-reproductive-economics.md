# Stage 12 — Preventive, diagnostic and reproductive economics

**Stage verdict: Fully functional** (with one Medium readout-persistence gap, `VET-04`) — every priced preventive/reproductive mechanic has a real handler and a persisted ledger/outcome, distinct from the flat `call_vet` and consult fees.

## Public tool / action and exact schema

- `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status` (`tools/registry/herd-health.ts`; all in `LIVESTOCK_ONLY_TOOLS`, `tools/registry.ts:485-495`).
- `schedule_sync_protocol`, `transfer_embryo`, `get_advanced_reproduction_status` (`tools/registry/advanced-reproduction.ts`; livestock-only).
- `manage_livestock action=pregnancy_check|assist_birth|call_vet|dehorn|castrate|tag_id|hoof_trim|dental`.
- `euthanize_livestock`.

## Registration / availability predicate

Livestock domain + herd required. Health programme tasks are skill-gated (`HEALTH_TASKS[*].minSkill`, `engine/herd-health-programme.ts:22-54`); reproductive protocols require a breedable herd (`engine/advanced-reproduction.ts:150-209`, `314-423`).

## Handler / engine mutation and prices

| Product | Price | Handler / engine |
|---|---:|---|
| `vaccinate` | 2,500¢ | `HEALTH_TASKS.vaccinate`, `runHealthDiagnostic` (`herd-health-programme.ts:145`) → `vaccinateHerd` |
| `preg_check` (diagnostic) | 1,800¢ | `HEALTH_TASKS.preg_check` (`:30-35`), `runHealthDiagnostic` persists a result |
| `lameness_score` | 900¢ | `HEALTH_TASKS.lameness_score` (`:36-41`) |
| `fec` | 1,200¢ | `HEALTH_TASKS.fec` (`:42-47`) |
| `scc` | 800¢ | `HEALTH_TASKS.scc` (`:48-53`) |
| Sync protocols | 26,000 / 32,000 / 38,000¢ | `SYNC_PROTOCOLS` (`advanced-reproduction.ts:40-62`), `scheduleSyncProtocol` (`:150`); Night AI via `advanceReproductionNight` (`:226`) |
| Embryo transfer | 250,000¢ | `EMBRYO_TRANSFER_COST_CENTS` (`:65`), `transferEmbryo` (`:314`), success 0.5 (`:68`) |
| Euthanasia | 15,000¢ + 2,500¢/head | `animal-care.ts:1001-1016` |
| `manage_livestock pregnancy_check` | 1,500¢ | `registry-livestock-husbandry.ts:599-666` |

`runHealthDiagnostic` charges the `veterinary` account (`herd-health-programme.ts:277`), draws a noisy result on `health.treatment`, records it, and routes vaccination through `vaccinateHerd`. Sync/ET post to `veterinary` (`advanced-reproduction.ts:136`) and record persisted protocol/transfer state.

**Gap (`VET-04`, Medium):** `manage_livestock action=pregnancy_check` charges 1,500¢ but returns only a readout (`bred`, `daysBred`, `dueInDays`, `rebreeding`) and does **not** append any persisted outcome (`registry-livestock-husbandry.ts:643-665`). The 1,800¢ `run_herd_diagnostic preg_check` path does persist, so the advertised mechanic is reachable — but an agent following the prompt's 1,500¢ price pays for a non-durable readout.

## Scheduler / Night caller

`advanceReproductionNight` (`advanced-reproduction.ts:226`) resolves timed AI at Night; `dueHealthTasks`/`healthProgrammeCoverage` (`:357`) drive alerts; `advanceConsultationNight` handles advice replies. All run through their Night pass, not the crop scheduler.

## Persisted state and invariants

`healthProgramme` seam bounded by `MAX_HEALTH_TASKS_PER_HERD = 12` (`herd-health-programme.ts:60`) and validated by livestock invariants; reproduction records bounded and validated by `assertAdvancedReproductionState`.

## Observation / alert

`dueHealthTasks` feeds `buildObservation` alerts (`lat.md/livestock-systems.md:55`); `advancedReproductionAlerts` is merged at `observe-views.ts:2141`; `get_advanced_reproduction_status` publishes pending AI.

## Ledger / NAV settlement

All prices are `postLedgerEntry` debits to `veterinary` with `cash` credits; cash re-derived from the ledger. Distinct from the 25,000¢ `professional_fees` consult and the 8,000¢ `call_vet`.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `HEALTH_TASKS` | `src/farmbench/engine/herd-health-programme.ts:22-54` |
| `runHealthDiagnostic` / `dueHealthTasks` | `src/farmbench/engine/herd-health-programme.ts:145`, `357` |
| `SYNC_PROTOCOLS` / `EMBRYO_TRANSFER_COST_CENTS` | `src/farmbench/engine/advanced-reproduction.ts:40-62`, `65` |
| `scheduleSyncProtocol` / `transferEmbryo` / `advanceReproductionNight` | `src/farmbench/engine/advanced-reproduction.ts:150`, `314`, `226` |
| `pregnancyCheckLivestock` (readout only) | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:599-666` |
| `euthanize_livestock` fees | `src/farmbench/tools/registry/animal-care.ts:1001-1016` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Exposed | All priced tools registered once, livestock-only | Pass | source-verified |
| Reachable | Herd/skill/breedable prerequisites enforced | Pass | source-verified |
| Executed | Real handlers, Night resolution for sync | Pass | source-verified |
| Effective | Costs charged and outcomes persisted (except 1,500¢ readout) | Partial | source-verified |
| Observable | Due-task and AI alerts published | Pass | source-verified |
| Settled | Distinct fees from consult/flat call | Pass | source-verified |

## Regression scenarios

- **Positive:** `run_herd_diagnostic task=preg_check` charges 1,800¢ and a later `get_herd_health_status` shows the recorded result; `schedule_sync_protocol ovsynch` charges 32,000¢ and Night resolves timed AI.
- **Negative:** After `VET-04` fix, `manage_livestock action=pregnancy_check` also appends a bounded persisted outcome readable on the next tick; a low-skill diagnostic returns a skill rejection with no charge.

Runtime: **not re-probed**. See `VET-04` in `findings-and-fixes.md`.
