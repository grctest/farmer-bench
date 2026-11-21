# Advanced-Reproduction Farmer — Scenario-Readiness Audit (v3)

## Scope

This audit evaluates whether FarmBench's narrow **assisted-reproduction tech tree** is exposed, reachable, and functional end-to-end through the public tool surface over one fixed-seed (seed `1`) 365-day season. The persona is an assisted-breeding technician: it books one paid synchronisation protocol per breedable herd, resolves timed AI on the `breeding.conception` stream at Night, performs donor-to-recipient embryo transfers, and tracks pending AI through calving. It does not select matings by index, manage natural service, or market. The question is whether assisted conception is live and economical, not whether the whole farming life works. Home life and succession are out of scope.

## Method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/livestock-systems.md#Advanced reproduction`, `lat.md/livestock-systems.md#Genetics and breeding`, `lat.md/livestock.md#Herds`, `lat.md/finance.md`, `lat.md/tool-domains.md`, and `lat.md/tool-catalog.md`.
2. This is a fresh re-analysis for a new prompt (70). No v1/v2 folder exists for this scenario; the related `agent-readiness-v3/breeding-genetics-farmer` audit was skimmed for context only. All findings below were re-derived from current source and live probes.
3. Adopted the persona and probed with `createRun({ seed: '1' })` → `createSession` → `invokeTool` (public dispatcher, no model provider). Probes covered: `buy_livestock`, `schedule_sync_protocol`, `transfer_embryo`, `get_advanced_reproduction_status`, `get_observation`, `manage_livestock`, `end_phase`/`end_day`, plus direct seed-draw computation via `uniform`/`rngPhaseCoordinate` and NAV via `snapshot`.
4. Traced all seven section-3 stages for exposure, reachability, and real state mutation/settlement, and verified each claim against the current source files named in section 4 and their live callers.

## Fresh bottom line

**What works now (verified with seed 1):**

- All three reproduction tools are registered with expressible arguments and live handlers (`src/farmbench/tools/registry/advanced-reproduction.ts:16-107`). `protocolId`, `herdId`, `donorHerdId` and `recipientHerdId` (and snake_case aliases) are present in the generated fallback schemas, so a native tool caller can send them. (Post-v2 wiring intact.)
- `scheduleSyncProtocol` is a real paid, gated mutation: one outstanding protocol per herd, cash/dues/species/record-cap checks, and a balanced `veterinary`/`cash` posting (`src/farmbench/engine/advanced-reproduction.ts:126-188`, `:105-124`). Probe: ovsynch booked day 1 for `32000` cents; a second booking returned `PRECONDITION_FAILED`.
- `advanceReproductionNight` is **live** in the shared Night pass (`src/farmbench/engine/labor-system.ts:544`). It resolves due protocols on `breeding.conception` (`src/farmbench/core/rng.ts:45`) times `conceptionProbability`, and writes `breeding.status='bred'` on success (`advanced-reproduction.ts:190-256`). Probe: an ovsynch booked day 1 resolved on Night day 11; on herd `H-003` it succeeded and set `bred`, on `H-002` it failed.
- `transferEmbryo` is paid (`250000` cents), seeded, species-compatible, and writes the recipient's breeding state plus a bounded record on success (`advanced-reproduction.ts:258-341`). Probe: `H-003 -> H-002` succeeded and made the recipient `bred`.
- Pending-AI alerts reach observation (`src/farmbench/engine/observe.ts:922`) with an `enablingTool`-free `event` alert: `"Timed AI due on H-002"` (`advanced-reproduction.ts:343-370`). Status tool reports protocols/transfers/pending.
- Gestation from assisted conception advances to live births: `advanceGestation`/`advanceHerdGestation` calve a `bred` herd and add litter head (`src/farmbench/engine/livestock-breeding.ts:57-75`, `:229-268`; called from `src/farmbench/engine/livestock-tick.ts:338`). Probe with a days-bred shortcut: head `0 -> 1`, breeding reopened to `open`.
- Genetics selectors are live elsewhere (`selectMatings`, `selectionIndex`, `inbreedingCoefficient` in `manage_livestock action='mating_plan'`/`get_genetics`), but they are **independent** of assisted reproduction (`src/farmbench/tools/livestock/registry-livestock-depth.ts:186`, `:593`).

**What breaks now:**

- **No sustainable breedable herd.** Buying an adult/aged cow (the only age-based route past the 450-day floor) writes a negative `bornYearIndex` and crashes the run on the next phase advance (`TypeError: genetics record … is invalid`). Buying with no age is breedable only in the day-1 pre-Night window; `daysSinceBirth` becomes 1 after the first Night and never reaches 450 in a 365-day season. AR-01 — Critical.
- **Timed AI is not economically better than plain AI.** `heatDetection:'synchronized'` scores `0.95` versus `observed: 1.0`; ovsynch net conception `0.678` is below plain AI `0.68`, for `32000` cents vs the `3500`-cent standard AI fee. Only cosynch (`0.711`) edges it. AR-02 — High.
- **Embryo transfer has no donor accounting and no genotype link.** The donor is unchanged after a transfer; there is no embryo supply, cap, sire/dam, or EPD propagation. AR-03 — High.
- **`cosynch` (the documented/described name) is rejected** as `UNKNOWN_PRODUCT`; only `co_synch` works. AR-04 — Medium.
- **`aiDay` is clamped to 365 with no rollover**; late bookings compress the interval and resolve early. AR-05 — Medium.
- **No sire/semen selection on the sync path** (`semenSku:'standard'` hardcoded), so the strategy's selection decision cannot be expressed. AR-06 — Medium.
- **Genetics and ET are disconnected**: real pedigree helpers have no live callers, newborn `inbreedingCoefficient` is hardcoded `0`, and no EPD gain reaches offspring or price. AR-07 — Medium.
- **Assistance is not rewarded economically.** A seed-1 365-day probe left NAV `32000` cents worse than no-op (exactly the protocol fee); calving adds head but no value/NAV term, and an un-fed herd collapses before calving. AR-08 — Medium.
- **Alerts are informational only** — no enabling/manual-resolve follow-up; Night resolves autonomously. AR-09 — Low.
- **`breedable()` excludes `feedlot`**, and the catalog has no `goat`/`doe` species, narrowing the seam. AR-10 — Low.

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| AR-01 | Critical | NEW | No sustainable breedable herd: adult purchase crashes on negative `bornYearIndex`; no-age purchase breedable only pre-first-Night. |
| AR-02 | High | NEW | Timed AI net conception <= plain AI while costing ~9x more. |
| AR-03 | High | NEW | Embryo transfer has no donor accounting and no donor-genotype link. |
| AR-04 | Medium | NEW | `cosynch` doc/description name rejected; only `co_synch` accepted. |
| AR-05 | Medium | NEW | Protocol `aiDay` clamped to 365; no year rollover for late bookings. |
| AR-06 | Medium | NEW | Sync/timed AI path hardcodes `semenSku:'standard'`; no sire selection. |
| AR-07 | Medium | NEW | Genetics selectors/pedigree helpers disconnected from assisted conceptions; EPDs hardcoded. |
| AR-08 | Medium | NEW | 365-day seed-1 probe rewards assistance negatively; calving adds no value/NAV term. |
| AR-09 | Low | NEW | Pending-AI alerts have no enabling/manual follow-up. |
| AR-10 | Low | NEW | `breedable()` excludes `feedlot`; `goat`/`doe` unreachable via catalog. |
| F-01 | — | FIXED | `advanceReproductionNight` wired into shared Night pass. |
| F-02 | — | FIXED | `advancedReproductionAlerts` surfaced in `buildObservation`. |
| F-03 | — | FIXED | Three repro tools registered with expressible args and live handlers. |
| F-04 | — | FIXED | Protocol/ET fees post balanced ledger entries and derive cash. |
| F-05 | — | FIXED | `advanceGestation`/`advanceHerdGestation` calving reachable from assisted `bred` state. |
| F-06 | — | FIXED | `breeding.conception` RNG stream present; seeded draws deterministic. |
| F-07 | — | FIXED | Protocol/transfer record caps enforced by bounds and invariants. |
| F-08 | — | FIXED | One outstanding protocol per herd enforced. |

## Document map

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Protocol booking](stage-2-protocol-booking.md)
- [Stage 3 — Timed AI](stage-3-timed-ai.md)
- [Stage 4 — Embryo transfer](stage-4-embryo-transfer.md)
- [Stage 5 — Alerts](stage-5-alerts.md)
- [Stage 6 — Calving](stage-6-calving.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **Critical** — a core persona action is unreachable or the run crashes; blocks the scenario outright.
- **High** — a headline capability is missing/decoupled from real state; the strategy cannot deliver its stated edge.
- **Medium** — the action works but is uneconomical, mislabeled, has a dead-end edge case, or leaves a narrower gap.
- **Low** — a minor coverage or ergonomics residual that does not block the main loop.
- **FIXED** — a post-v2 defect verified closed in current code; kept for continuity, not an open finding.
- **NEW** — surfaced by this fresh audit; no corresponding v1/v2 item.
