# Verification — colostrum-neonatal (67)

## Hard constraints honoured

- No bash/shell, tests, lint, typecheck, `lat check`, scripts, or providers.
  Tools used: read, glob, grep, lat_locate, write (only under
  `prompt_results/agent-readiness-v6/colostrum-neonatal-farmer/`).
- Runtime **not re-probed**: no dispatcher run, no seed executed. All claims
  are source-verified (current `src/farmbench`), committed-artifact
  (`README.md` reference figures), or historical (prompt notes). No
  `runtime-probed` claims are made.

## §1 design-doc reading

Enumerated all Markdown files directly under `lat.md/` via glob (58 files;
`lat.md/tests/**` and `lat.md/.cache/**` excluded per prompt). The prompt’s
named map files `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`,
`lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` do **not**
exist directly under `lat.md/` in the current tree (glob-verified absent) —
recorded, not treated as evidence. Root `README.md` and `CHANGELOG.md` read
in full. Focused in-full reads: `livestock-systems.md` (Nutrition/Welfare/
Routine/Predation sections), `livestock.md`, `nutrient-herd-detail.md`,
`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`,
`compliance-trade.md` (Food safety), `finance.md` (Ledger). Remaining §1
files were inventoried by glob only — a stated deviation from “read all”
under the no-shell constraint budget. No `plans/` or `deferred/` read.

## Source trace performed

Registry (`registry.ts#TOOL_REGISTRY`, `exportToolSchemas`,
`availableToolsForState`, `providerVisibleTools`) → fallback schemas
(`input-schema-fallbacks.ts#fallbackArgKeysFor`, TS key lists) →
`normalizeToolArgKeys` (`registry-types.ts:358`) → `validateToolArgs`/
dispatcher phase gates (`dispatcher.ts:1143-1224,569-582`) → handlers
(`foundation.ts#{give_colostrum,get_herd_status}`, `livestock.ts`,
`registry-livestock-followups.ts#colostrumFollowup/mineralsFollowup`,
`registry-livestock-husbandry.ts#assistBirthLivestock/parturitionLivestock`)
→ engine (`livestock-nutrition.ts`, `livestock-husbandry.ts#dystociaAtCalving`,
`livestock-breeding.ts#advanceGestation/advanceHerdGestation`,
`livestock-tick.ts#advanceHerdForTick`, `livestock-tick-helpers.ts`,
`livestock-health.ts`, `food-safety.ts` via lat) → observation
(`observe.ts#buildObservation`, `observe-alerts.ts`, `foundation.ts#herdStatus`)
→ ledger/scoring/invariants (`ledger.ts#postLedgerEntry` call sites,
`scoring.ts` via grep, `invariants-livestock.ts:78-95`).

Caller searches (grep-verified): `giveColostrum` (followups only),
`colostrumMortalityInputs` (tick + helpers), `applyMineralTick` (tick),
`applyNightlyCopperDose` (tick only), `resetColostrumForYear` (nutrition
internal only), `recordHerdBirth` (tick + husbandry ×2).

## Known verification limits

1. **Minified schema JSON.** `input-schema-fallbacks.json` is a 5-line file
   whose tool-table line exceeds the grep record limit; whether its
   `give_colostrum`/`manage_livestock` entries admit `litres`, `calves`,
   `litresPerCalf` is **unverified**. TS-side lists (COMMON/V3/V6/CROSSFIX)
   contain none of these keys. Stage 2 marks this Partial/Unverified rather
   than claiming parity or failure.
2. **Birth `valueCents` revaluation** by Night finalize was not traced to a
   symbol; stage 6 records it unverified instead of as a defect.
3. **Second-cycle / 365-day completion** is source-traced (reset + next
   gestation) but not runtime-probed; no terminal-state claim is made.
4. No `lat check` was run (hard constraint); §6 deliverables were not
   graph-validated.
