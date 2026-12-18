# Stage 2 — Scouting

**Question:** `scout_wildlife` — field aliases, standard scouting fee, noise bounds, bounded observations, and creation of the optional wildlife seam.

**Stage verdict:** **Partially functional.** The action is exposed, reachable, executed, persisted and bounded, and it does create the seam. Two defects: the paid call itself activates hidden damage with no control (M-62-1), and the standard owner-hour charge is omitted (W-62-3). No runtime probe was run.

## Evidence matrix

| Claim | Evidence class | Source symbol |
|---|---|---|
| `scout_wildlife` registered once, `field_work`, `M/A/E`, order 91.1 | source-verified | `src/farmbench/tools/registry/wildlife.ts:28–37`; `src/farmbench/tools/registry.ts:155, 844` |
| Accepts `fieldId`/`field_id` through `stringArgAny` | source-verified | `src/farmbench/tools/registry/wildlife.ts:39`; alias authority `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` (354), `field_id: 'fieldId'` at 276 |
| Charges the standard scouting fee (1,500¢ + ceil(25¢×acres)) | source-verified | `src/farmbench/tools/registry/wildlife.ts:48`; `src/farmbench/engine/scouting.ts#SCOUTING_BASE_FEE_CENTS` (20), `#SCOUTING_CENTS_PER_ACRE` (23), `#scoutingCostCents` (34) |
| Noise multiplier hardcoded to 1; caller `noiseMultiplier` ignored and echoed | source-verified | `src/farmbench/tools/registry/wildlife.ts:46, 60–65, 123–125`; `src/farmbench/engine/wildlife.ts#wildlifeObservation` (232–269) |
| Noise clamped to 0.5–2; observation clamped to 0..1; all-zero draw stays zero | source-verified | `src/farmbench/engine/wildlife.ts:242–267` |
| Observations capped at 12 per field, pruned to 30-day freshness on write | source-verified | `src/farmbench/engine/wildlife.ts#MAX_WILDLIFE_OBSERVATIONS_PER_FIELD` (140), `#WILDLIFE_OBSERVATION_MAX_AGE_DAYS` (146), `#recordWildlifeObservation` (788–795) |
| Scouting creates the field wildlife seam, activating damage with no control | source-verified | `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` (813–824); `#wildlifeFieldFactor` (510–529) |
| Zero draw on an unseamed field is not charged and returns `NO_WILDLIFE_OBSERVATION` | source-verified | `src/farmbench/tools/registry/wildlife.ts:78–93`; `src/farmbench/engine/wildlife.ts:796–803` |
| Owner hours are not charged (the `scout_field_visit` sibling does) | source-verified | `src/farmbench/tools/registry/wildlife.ts:94–106` vs `src/farmbench/tools/registry/info-economy.ts:662–663`; `#scoutingOwnerHours` at `scouting.ts:42` |
| Payment posts a balanced `crop_protection`/`cash` ledger pair and mirrors cash | source-verified | `src/farmbench/tools/registry/wildlife.ts:94–115`; `src/farmbench/engine/ledger.ts#postLedgerEntry` (150) |
| The activation side effect and hidden pressure are the still-open M-62-1 | source-verified (re-derived) / historical lead | `prompts/scenario-prompts/62-vertebrate-pest-farmer.md:83`; `frontend_reports/62-vertebrate-pest-farmer/report.md:60` |

## Complete trace

**Public tool / action and exact schema.** `scout_wildlife`, domain `field_work`, action `scout_wildlife`, phase `M/A/E`, order 91.1. Generated provider schema (no hand-written `inputSchema`) from `fallbackInputSchema` (registry.ts:435): `field_id`/`fieldId` survive `readToolArgKeys`/`mutationToolArgKeys` filtering because "field" is in the description; `noiseMultiplier`/`noise_multiplier` are in `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.ts:104`) and the domain-wide dispatch schema accepts them; `dry_run` is injected (field_work is a dry-run domain). The handler reads only `fieldId`/`field_id` and `noiseMultiplier` (the latter only to echo it as ignored).

**Registration and availability predicate.** As stage 1: one entry, no `available`/`prerequisite`; admitted wherever phase `M/A/E` is active. No cash is required to be *advertised* — the handler checks cash at invoke time and returns `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` (49–58).

**Handler.** `invoke` (37–128): resolve field → read seed from `context.seed` (44–45) → capture `seamWasActive` (47) → compute `costCents` (48) → check cash (49) → draw `wildlifeObservation(field, clock, seed, 1)` (60–65) → call `recordWildlifeObservation` (66–71). If the record is a no-op (all-zero values on an unseamed field), it returns `NO_WILDLIFE_OBSERVATION` with `costCents: 0` and `damageModelActivated: false` (78–93). Otherwise it posts the ledger (94–106) and returns `OK` with `values`, `seamActive` and `damageModelActivated: !seamWasActive && seamActive` (107–127).

**Engine mutation.** `recordWildlifeObservation` (771–826) validates ids, prunes stale observations, enforces the 12-record cap, stamps a unique `WS-*` id via `uniquePrefixedId('WS', taken)` (804–812), and writes `field.wildlife = { controls: existing, observations: [...pruned, record], ...strictGate }` (813–824). The handler then posts the balanced ledger entry and recomputes `finance.cashCents` from `accountBalanceCents(ledger, 'cash')`.

**Scheduler / Night caller.** None. This is a synchronous direct charge, not a work order; no scheduler binding or capacity is involved.

**Persisted state and invariants.** `WildlifeFieldState` (`src/farmbench/engine/state/field-state.ts:357`); invariant bounds at `src/farmbench/engine/state/invariants-extra.ts:566–595` enforce the control/observation caps, control-id validity, days 1..365, and observation values finite in 0..1. The dispatcher calls `assertStateInvariants` on the committed replacement state (`dispatcher.ts:1618–1625`).

**Observation / alert.** The recorded noisy values are read back by `freshWildlifeObservation`/`observedWildlifePressureStatus` and published through `get_wildlife_status` (stage 1) and `get_observation` (`observe-alerts.ts:3958`). High observed pressure creates an alert through `wildlifeAlerts` (`wildlife.ts:829–880`); see stage 6.

**Ledger / NAV settlement.** One balanced posting per successful visit (`crop_protection` debit, `cash` credit); cash mirrored on `finance`. The cost is expensed, not capitalised, so it reduces NAV only through cash. Complaints that later arise write down standing NAV (stage 6).

**Exact source symbol summary.** `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` (scout invoke); `src/farmbench/engine/wildlife.ts#wildlifeObservation`, `#recordWildlifeObservation`, `#freshWildlifeObservation`; `src/farmbench/engine/scouting.ts#scoutingCostCents`, `#scoutingOwnerHours`; `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## Gate assessment

- **Exposed:** pass — one entry, correct phase/domain, aliases admitted.
- **Reachable:** pass — only cash and a real field id are needed; no hidden opening state.
- **Executed:** pass — dispatcher normalization/validation → handler → real engine mutation.
- **Effective:** partial — records a bounded observation and creates the seam, but the seam flips on hidden damage (M-62-1), and the advertised owner-hour cost is not charged (W-62-3).
- **Observable and recoverable:** partial — `values`, `costCents`, `seamActive` and `damageModelActivated` are returned; the hidden pressure behind the activation is not.
- **Settled and durable:** pass — ledger balanced, cash mirrored, caps enforced, record persists across ticks and years through invariant checks.
- **Repeatable and economical:** mechanically repeatable up to 12 fresh records; economics not established (see stage 7).
