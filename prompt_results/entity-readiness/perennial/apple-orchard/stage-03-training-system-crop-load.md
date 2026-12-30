# Stage 3 — Training system and crop load

## Scope

Verify `TRAINING_SYSTEMS` and `TRAINING_SYSTEM_FACTORS`, that both yield and
establishment cost change per system, that `thinFruit` accepts only a finite
0–100 `cropLoadPct` inside 100–160 and once per year, and that a caller cannot
set a load that bypasses the overload penalty.

## Design intent (docs)

`lat.md/crops.md` L144–148 (training system establishes a priced block; crop
load feeds `perennialBlockFactor`); `lat.md/tool-catalog.md` L169
(`thin_perennial_fruit` required alternatives).

## Trace

- **Systems:** `TRAINING_SYSTEMS`
  (`src/farmbench/engine/perennial-blocks.ts` L233–238) = `open_center`,
  `vertical_shoot`, `pergola`, `spur_pruned`; `TRAINING_SYSTEM_FACTORS`
  (L241–253) = 1/1, 1.08/1.05, 1.15/1.18, 0.96/0.92.
- **Cost effect:** `perennialBlockValueCents` (L278–289) multiplies
  `acres × establishmentCostCentsPerAcre × costFactor`.
- **Yield effect:** `harvestBlock` (L1017–1021) multiplies the bearing yield by
  `TRAINING_SYSTEM_FACTORS[...].yieldFactor`; `perennialBlockView` exposes the
  same `trainingSystemYieldFactor`.
- **Tool:** `thin_perennial_fruit` (`registry/perennial-blocks.ts` L301–360);
  action `thin_perennial_fruit`, domain `field_work`, phase `M/A/E`; inline
  closed schema requiring `fieldId|field_id` and `cropLoadPct`; also in
  `REQUIRED_TOOL_ARGS` (`registry.ts` L608).
- **Validation:** handler reads `numberArg(...cropLoadPct, NaN)`; engine
  `thinFruit` (L565–609) rejects non-finite / `<0` / `>100` with
  `VALIDATION_ERROR` (L578–580).
- **Window:** `inWindow(clock.day, 100, 160)` (L581–583) →
  `PRECONDITION_FAILED` outside.
- **Once per year:** `block.lastThinYearIndex === clock.yearIndex` →
  `PRECONDITION_FAILED` (L584–586).
- **Cost/ledger:** `max(1, round(acres × 32_000))`; `INSUFFICIENT_FUNDS` if
  cash short; `applyBlockWork` writes `lastThinYearIndex`, `lastThinDay`,
  `cropLoadPct: round(...)`, and posts `labor`/`cash` once (L588–609, L611–645).
- **Overload penalty:** `perennialBlockFactor` (L1483–1486) reads persisted
  `cropLoadPct`; when `load > targetCropLoadPct` (65) it multiplies by
  `1 − min(0.25, (load − 65) × 0.005)`. A caller can lower load by thinning but
  cannot store >100 or a non-finite value; the factor is recomputed at harvest
  from persisted state, never from caller labels.
- **Observation/alert:** `perennialBlockView` exposes `cropLoadPct`,
  `targetCropLoadPct`, `thinDue`, window dates, and `nextTool`;
  `perennialBlockAlerts` emits `perennial:thin:<fieldId>` with enabling tool
  `thin_perennial_fruit`.

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Four systems and factors | `perennial-blocks.ts` L233–253 | source-verified |
| Cost factor applied | L278–289 | source-verified |
| Yield factor applied at harvest | L1017–1021 | source-verified |
| `thin_perennial_fruit` exposed/closed schema/M/A/E | registry L301–360, `registry.ts` L608 | source-verified |
| Finite 0–100 load validation | L578–580 | source-verified |
| Thin window 100–160 | L581–583 and profile L118–119 | source-verified |
| Once-per-year guard | L584–586 | source-verified |
| Paid via `applyBlockWork` once | L588–645 | source-verified |
| Overload penalty consumes persisted load | L1483–1486 | source-verified |
| Alert and observation | L1872–1980, L1731 | source-verified |

## Gate checklist

- Exposed: PASS.
- Reachable: PASS (phase M/A/E, cash-gated, no certifications).
- Executed: PASS — synchronous mutation + single ledger posting.
- Effective: PASS — persists and feeds harvest factor and alerts.
- Observable: PASS — window and due dates surfaced.
- Recoverable: PASS — `VALIDATION_ERROR` / `PRECONDITION_FAILED` /
  `INSUFFICIENT_FUNDS` are specific and non-destructive.

## Outcome

**Functional**. No finding. Note `thinFruit` is allowed on a juvenile block;
that is not a blocker because the age gate still prevents harvest.

Evidence class: `source-verified`. Runtime: not re-probed.

