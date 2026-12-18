# Stage 5 — Control installation

**Verdict: Partially functional.** The priced, capped, habituating control genuinely suppresses rabbit in the damage math; the only rabbit-targeting control is multi-target and short-lived, and the schema advertises aliases the handler does not read.

## Evidence matrix

| Gate | Claim | Exact symbol / source | Class | Verdict |
|---|---|---|---|---|
| Exposed | `WILDLIFE_CONTROLS` + `repellent` | `wildlife.ts#WILDLIFE_CONTROLS` (93–131); `repellent`: 900¢/ac, 0.38 efficacy, 30 d, 0.009/day habituation, targets deer/rabbit/goose | source-verified | pass |
| Reachable | Handler `install_wildlife_control`, M/A/E, payback enforced by default | `tools/registry/wildlife.ts:131–179`; `installWildlifeControl` (661–765) | source-verified | pass |
| Executed | Charges published cost via balanced ledger | lines 684–687, 715–727; cash reset via `accountBalanceCents` (743–746) | source-verified | pass |
| Executed | Cap 4 active controls, duplicate and cash guards | lines 675–690 (`DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`) | source-verified | pass |
| Executed | Habituation + duration | `controlEfficacy` (271–291): expiry after `persistenceDays`, linear decay `efficacy − elapsed×habituationPerDay` | source-verified | pass |
| Effective | Suppresses the same damage math | `wildlifeDamageRemainingForSpecies` (410–429) used by `wildlifeFieldFactor:524` | source-verified | pass |
| Settled | Control seam persists across ticks/year bounds | `WildlifeControlRecord` (state/field-state.ts 341–346); `runTick` carries state; `invariants-extra.ts:575–583` | source-verified | pass |
| Effective | **Multi-target / short-lived / decays to ~0.11** | `repellent.targetIds` (116) and decay math (285–290) | source-verified | **partial — RAB-04** |
| Exposed | **Advertised `advisory_only`/`enforcePayback*` aliases ignored** | `input-schema-fallbacks.ts:112–117` vs handler read at tool line 160 only | source-verified | **Low — RAB-06** |

## Source-derived arithmetic (not runtime-probed)

- Cost for `A` acres = `max(1, round(A × 900))` cents (`installWildlifeControl` 684–687); e.g. 40 ac = 36,000¢. Posted as `crop_protection` debit / `cash` credit (719–726).
- `repellent` efficacy at elapsed `e` days = `round((0.38 − 0.009e)×1000)/1000`: 0.38 at e=0, **0.11 at e=30** (the published persistence boundary), 0 at e≥43 (since `0.38−0.009×43 < 0`). It cannot cover rabbit's 90-day vulnerable window with one purchase; renewal is possible because the cap counts only controls with `controlEfficacy > 0` (675–677), so expired records free cap slots, while `uniquePrefixedId('WC', taken)` (706–710) still prevents id reuse.
- `targetObservedPressure` takes the **maximum** over `deer`, `rabbit`, `goose` (`wildlife.ts:293–306`), and `wildlifeTreatmentDecision` computes the threshold as the max over those targets (376–381). A high deer/goose sighting can therefore drive the rabbit-control payback, and a low rabbit reading can be masked — the decision is not rabbit-specific (RAB-04).

## Complete trace

- **Public tool/action + schema:** `install_wildlife_control` hand-written closed schema (`schemaWithExtraArgs`, tool 140–146) — generated keys ∪ `{advisoryOnly:boolean}` ∪ `dry_run`, `additionalProperties:false`; fallbacks also advertise `advisory_only`, `enforcePayback`, `enforce_payback`.
- **Registration/availability:** single entry order 91.2, `field_work`, M/A/E, no `available`/`prerequisite`; `TOOL_ARG_ALIASES` mirrors `noise_multiplier` but **not** `advisory_only` (`registry-types.ts:330–347`).
- **Handler:** tool lines 147–177 → `installWildlifeControl(..., {requireEconomicPayback: input['advisoryOnly'] !== true, seed: context.seed ?? 'farmbench'})`.
- **Engine mutation:** appends one `WildlifeControlRecord`, posts one ledger pair, recomputes `finance.cashCents`; no work order/scheduler binding — this is a direct purchase like other direct-charge chores.
- **Scheduler/Night caller:** none at install; suppression is consumed every agronomy tick via `wildlifeFieldFactor`; Night settlement persists quality.
- **Persisted state + invariants:** `field.wildlife.controls` (4 cap), ids `WC-*`, `installedYearIndex`/`installedDay`; `invariants-extra.ts:569–583` bounds count and day; `runTick` (tick.ts 83–119) carries the seam across tick/phase/year boundaries.
- **Observation/alert:** returned `data` includes `economicThreshold`, `netBenefitCents*`, `economicPayback`, `controlCatalogue`; `get_wildlife_status` lists installed controls with remaining efficacy; high pressure raises `install_wildlife_control` alerts (`wildlife.ts:857–866`).
- **Ledger/NAV settlement:** balanced `crop_protection`/`cash` posting; NAV cash via `scoring.ts:307–308`; no resale value for a control (pure expense), consistent with an operating input.
- **Exact source symbols:** `WILDLIFE_CONTROLS`, `installWildlifeControl`, `controlEfficacy`, `wildlifeDamageRemainingForSpecies`, `wildlifeTreatmentDecision`, `targetObservedPressure`, `uniquePrefixedId`, `postLedgerEntry`, `accountBalanceCents`.

## Findings

- **RAB-04 (Medium)** — multi-target, short-lived, rapidly decaying control; cannot cover the full rabbit window.
- **RAB-06 (Low)** — schema advertises `advisory_only`/`enforce_payback` aliases that the handler neither reads nor echoes.

## Resolved since prior audit

- **Resolved (WLD-*-09/05):** `advisoryOnly` is declared and payback is enforced by default — verified at tool lines 140–163. RAB-06 is a narrower, distinct alias-drift issue and is not a re-report of that fix.
- The historical "WLD-R1 payback priced from the cap (Low)" is carried to stage 3 as RAB-01 (High); the earlier stage-5 "partial" verdict is re-derived from current habituation/cap code rather than inherited.
