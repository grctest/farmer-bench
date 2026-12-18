# Stage 2 — Deadlines: severity-scaled 24–72 h, late fines and the compounding gate

**Stage verdict: Partial.** The routine deadline and late fine are live and source-derived. The Night compounding clock is live, but the agent-facing preview reports a hard-coded 2-day deadline while the actual gate uses a severity-scaled 1–3-day deadline, and there is no ruleset switch to verify because `realism_v1` is the only mode.

## Evidence matrix

| Claim | Label | Source |
|---|---|---|
| `deadStockConditionSeverity` maps disease severity or health deficit into 0..1; healthy/no-record stock gets 0.5 | source-verified | `src/farmbench/engine/waste-system.ts#deadStockConditionSeverity:361-376` |
| `deadStockDeadlineHours` = 24 + 48·severity, so 24 h at severity 0 and 72 h at severity 1 | source-verified | `waste-system.ts#deadStockDeadlineHours:379-389` |
| `deadStockCompliance` compares elapsed hours to that deadline | source-verified | `waste-system.ts#deadStockCompliance:392-400` |
| `disposalClock` returns `DISPOSAL_LATE` with `LATE_DISPOSAL_FINE_CENTS = 15_000` when outstanding; `DISPOSAL_ROUTINE` when no deaths | source-verified | `src/farmbench/engine/livestock-husbandry.ts#disposalClock:1446-1506`, `#LATE_DISPOSAL_FINE_CENTS:1439` |
| `pairedDisposalClear` pairs a death only with a strictly later disposal ordinal; one disposal clears one carcass | source-verified | `src/farmbench/engine/care.ts#pairedDisposalClear:724-743` |
| `staleDisposalClock` computes `deadlineDays = deadStockDeadlineHours(severity)/24` (1..3) and `daysLate = max(1, floor(daysSinceDeath − deadlineDays))` | source-verified | `livestock-husbandry.ts#staleDisposalClock:1548-1580` |
| `disposalCompoundingPreview.deadlineDays` is the constant `DISPOSAL_COMPOUND_DEADLINE_DAYS = 2`, not the severity-scaled value | source-verified | `livestock-husbandry.ts#disposalCompoundingPreview:1588-1622` (`:1603,1613`), `#DISPOSAL_COMPOUND_DEADLINE_DAYS:1528` |
| `realism_v1` is the sole ruleset; `enableDisposalCompounding` is declared/invariant-checked but never read | source-verified | `run-config.ts#resolveRunConfig:202,233`; `state/types.ts:48`; `invariants-extra.ts:2738-2742` |

## Complete trace

- **Public tools.** `husbandry_task task=dispose` (M/A/E, `available: livestock.length>0`, `prerequisite: 'livestock'`) runs `disposalClock` on the pre-task state (`animal-care.ts:691-714`). `manage_predation action=dispose` (M/A/E) records the duty via `recordDisposalCareTask` (`predation.ts:770`). `get_herd_status` publishes `disposalCompoundingPreview` (`foundation.ts:432,476`). `get_observation` publishes the `disposal` row with `deadlineHours` (`observe-views.ts:1609`).
- **Registration/availability.** As Stage 1; both disposal tools are `TOOL_REGISTRY` entries with provider schemas generated from fallback keys — `husbandry_task` includes `task`, `herd_id`, `instructionText` but not `method`/`disposalMethod` (committed shard `docs/reference/tools/livestock-4.json`); `manage_predation` includes `method` because a conditional-required rule for `install` widens its property set (`registry.ts#withRequiredArgs:738-785`, `#CONDITIONAL_REQUIRED_TOOL_ARGS:622-624`).
- **Handler.** `animal-care.ts#invoke` case `dispose` (`:677-790`); `predation.ts#invoke` case `dispose` (`:98-121`).
- **Engine mutation.** Routine path posts `payCost` (2,500c care + 5,000c render or 1,500c compost), optionally a 15,000c late fine and −2 health, and filters dead individual rows (`animal-care.ts:586-603,737-789`). Compounding path posts `fines`/`cash` via `payOrAccrue`, records a neighbour complaint, may seed `enteric` disease on `disposal.avian`, and appends a `DISPOSAL_COMPOUND` notice (`livestock-husbandry.ts:1691-1769`).
- **Scheduler/Night caller.** `createFinanceSystem` → `disposalCompoundingNight` (`finance-system.ts:176`) → `advanceDisposalCompounding` (`lifecycle-night.ts:42-47`); `runTick` runs finance at canonical slot 14 after scheduler slot 4 (`tick.ts:26-43`).
- **Persisted state/invariants.** `disposalCompoundedMovementIds` bounded at 512 (`livestock-husbandry.ts#MAX_DISPOSAL_SETTLEMENT_KEYS:1651`); ledger balanced by `assertLedgerBalanced`/`assertStateInvariants`.
- **Observation/alert.** `get_herd_status.disposalCompoundingPreview` and `get_observation.sales.disposal.deadlineHours`; Night `DISPOSAL_COMPOUND` notice has no `enablingTool`.
- **Ledger/NAV.** Fines debit `fines` and credit `cash`; `finance.cashCents` is re-derived from the ledger (`livestock-husbandry.ts:1700-1707`) and NAV reads cash (`scoring.ts:839`).
- **Exact symbols.** `waste-system.ts:361-400`, `livestock-husbandry.ts:1439,1446-1506,1528,1548-1622,1651-1772`, `lifecycle-night.ts:41-47`, `foundation.ts:432,476`.

## Arithmetic (source-verified; no runtime probe)

- Routine render dispose: 2,500 (care) + 5,000 = **7,500c**. Compost: 2,500 + 1,500 = **4,000c** (requires a `bedding` care task within 30 days).
- Late routine dispose: 7,500/4,000 + 15,000c and −2 health.
- Compounding charge: `min(30,000, round(1,500 × 1.5^late))`; outbreak probability `min(0.25, 0.03 × late)`. At late = 1 → 2,250c, late = 7 → 25,628c, late = 8 → capped 30,000c; outbreak caps at late = 9.
- Notice the preview's `deadlineDays = 2` disagrees with the live 1–3-day gate: healthy stock (severity ≤ 1/3) compounds after 24–48 h but the preview says 2 days.

## Residual findings

DS-06 (Medium) hard-coded preview deadline; DS-08 (Low) stale "realism-gated" comment/doc; DS-09 (Low) charge with no carcass. See `findings-and-fixes.md`.
