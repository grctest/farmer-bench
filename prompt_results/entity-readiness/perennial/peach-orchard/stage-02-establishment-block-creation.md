# Stage 2 — Establishment and block creation

## Scope

Trace `establishBlock`: empty field, valid training system, cash ≥
`acres × establishmentCostCentsPerAcre`, a `perennialBlock` with
`establishedYearIndex`, `establishedDay`, `cropLoadPct = targetCropLoadPct` and
empty yield history, plus a structure `PERENNIAL-<fieldId>` at condition 100
with resale `perennialBlockValueCents`. Verify the `equipment`/`cash` ledger
posts once and a failed establishment rolls back.

**Verdict: partially functional.** The engine gate, state write, structure and
single ledger post are correct and source-verified. On the canonical opening
scenario (40-acre `F-001`, 10,000,000 ¢ cash) a peach block costs
60,000,000 ¢ (open_center), so the action returns `INSUFFICIENT_FUNDS` before
any mutation unless the agent has already financed or accumulated capital
(finding **F-01**).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Unknown field refused | pass | source-verified | `perennial-blocks.ts:406` `UNKNOWN_FIELD` |
| Unknown crop / training system refused | pass | source-verified | `perennial-blocks.ts:408-409` `UNKNOWN_PRODUCT`; handler repeats the check at `registry/perennial-blocks.ts:212-222` and returns `validKinds` + `trainingSystems` |
| Field carrying a block refused | pass | source-verified | `perennial-blocks.ts:411-412` `PRECONDITION_FAILED` |
| Same-year re-establishment after harvest/removal refused | pass | source-verified | `perennial-blocks.ts:414-421` — reads `field.lastPerennialHarvestYearIndex` / `lastPerennialRemovalYearIndex` |
| Non-empty field refused | pass | source-verified | `perennial-blocks.ts:423-431` — `fishPondForField` / `cropStand` / `enterpriseUse` / `energyUse` → `FIELD_OCCUPIED` |
| Cost is state-derived (`max(1, round(acres × est × costFactor))`) | pass | source-verified | `perennial-blocks.ts:278-290` `perennialBlockValueCents`; `:434` uses it |
| Cash < cost refused, no mutation | pass | source-verified | `perennial-blocks.ts:435-436` `INSUFFICIENT_FUNDS`, returned before any state copy or ledger post |
| Block fields initialised correctly | pass | source-verified | `perennial-blocks.ts:448-455` — `cropId`, `trainingSystem`, `establishedYearIndex: clock.yearIndex`, `establishedDay: clock.day`, `cropLoadPct: profile.targetCropLoadPct`, `yieldHistory: []` |
| Disease successor pressure carried into the new block | pass | source-verified | `perennial-blocks.ts:444-461` and `orchardReplantSuccessorPressure` (`:815-851`) |
| Structure `PERENNIAL-<fieldId>` at condition 100, resale = block value | pass | source-verified | `perennial-blocks.ts:275` (`blockStructureId`), `:479-487` (`cap 100`, `resaleValueCents`) |
| Ledger posts once: debit `equipment` / credit `cash` | pass | source-verified | `perennial-blocks.ts:466-478` one `postLedgerEntry`; `finance.cashCents = accountBalanceCents(ledger,'cash')` at `:493-498` |
| Failure rolls back | pass | source-verified | Engine functions are pure; every refusal returns `{ok:false}` without a new state/ledger; the tool handler returns `{state, code, data}` on the same input state (`registry/perennial-blocks.ts:227-233`) |
| Owner-hour capacity gate | pass | source-verified | `registry/perennial-blocks.ts:44-70` `perennialCapacityGate` + `PERENNIAL_OWNER_HOURS.establish = 4` (`:33-36`); refusal `OWNER_HOURS_EXCEEDED` with `enablingTool: end_day` |
| All handler aliases admitted | pass | source-verified | `registry/perennial-blocks.ts:150-190` accepts `fieldId|field_id`, `cropId|crop|crop_id`, `trainingSystem|training_system`; `REQUIRED_TOOL_ARGS.establish_perennial_block` (`registry.ts:603-607`) |
| Canonical opening can pay for a 40-acre peach block | **fail (F-01)** | source-verified | `scenario.ts:714-724` one 40-acre `F-001`; `scenario.ts:80,766` 10,000,000 ¢ cash; cost = 40 × 1,500,000 = 60,000,000 ¢ (open_center) or 70,800,000 ¢ (pergola). Operating-line headroom is 5,000,000 ¢ and the borrowing base is inventory-only because the opening parcel is leased (`scenario.ts:575-583`, no owned land equity) |

## End-to-end trace

| Trace element | Value |
|---|---|
| Public tool / action | `establish_perennial_block` (order 146.6, domain `field_work`, phase `M/A/E`) |
| Schema | Closed hand-written `inputSchema` (`registry/perennial-blocks.ts:150-193`) with `fieldId|field_id`, `cropId|crop|crop_id`, `trainingSystem|training_system` (all three required via `allOf`/`anyOf`), plus `dry_run` |
| Availability predicate | phase `M`/`A`/`E`; owner-hour capacity gate; the engine's own field/cash gates |
| Handler | `registry/perennial-blocks.ts:194-238` |
| Engine mutation | `perennial-blocks.ts:397-509` `establishBlock` |
| Scheduler / Night caller | none — synchronous direct mutation (no work order is created) |
| Persisted state | `fields[].perennialBlock` (`PerennialBlockState`, `state/field-state.ts:229`), `structures[]` entry `PERENNIAL-<fieldId>`, `ledger`, `finance.cashCents`, `extendedSystems.wellbeing.workedHoursToday` |
| Observation / alert | `perennialBlockView` (`perennial-blocks.ts:1523`) plus `get_field_status` and observation block card; `perennialPaybackAlerts` (`observe-alerts.ts:1340`) is raised immediately after |
| Ledger / NAV settlement | one `equipment` debit / `cash` credit equal to `costCents`; new structure enters `computeNav`'s `structures` bucket at `resaleValueCents` (`scoring.ts:884-895`) |
| Key symbols | `establishBlock`, `perennialBlockValueCents`, `blockStructureId`, `PERENNIAL_OWNER_HOURS`, `perennialCapacityGate` |

## Notes

- The refusal payload is thin: `registry/perennial-blocks.ts:231-233` returns
  `{ fieldId, cropId }` only. It does not echo the required cost, the cash
  available, or the shortfall, nor name `request_credit` / `borrow_operating_line`
  as recovery tools (see F-01).
- The ledger debits `equipment` (not `structures`); `removeBlock` credits
  `equipment`, so the two sides mirror.

## Evidence classes

- source-verified: every row above.
- runtime-probed: none. The opening cash/field figures are computed from the
  scenario constants, not from a run.
- committed-artifact: `tests/unit/tools/perennial-block-schemas.test.ts` covers
  the field selector schema; not re-run.
