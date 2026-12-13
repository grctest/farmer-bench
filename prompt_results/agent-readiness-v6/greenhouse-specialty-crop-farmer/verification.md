# Verification - greenhouse-specialty-crop-farmer

## Fixed setup

Seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm"
(standard difficulty, $100,000 opening capital), horizon 365 days. **Runtime not
re-probed** (no dispatcher probe authorized). No test suite or full check chain was
run, per the batch rules.

## Verified (source-verified)

- Single `manage_greenhouse` entry (`src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`);
  `get_protected_structure_status` and `get_postharvest_status` exist
  (`crop-animal-expansion.ts:233,136`).
- `advanceGreenhouseNight` is called unconditionally from the Night pass
  (`src/farmbench/engine/labor-system.ts:557`), with no owner-only gating.
- `advanceProtectedNight` is consulted by `runNightAutomations`
  (`src/farmbench/engine/automation.ts:802`) and the two energy passes do not
  double-charge (memo overlap check).
- Structure capital posts to `equipment` and appends a NAV-bearing `structures`
  record; ids are monotonic against live and ledger-memo ids
  (`protected-cultivation.ts#buildProtectedStructure`, `#nextProtectedStructureId`).
- `frostBufferC`/`protectedYieldFactor` are consumed by agronomy and water
  operations (`agronomy.ts:1798,1829,2093`, `water-operations.ts:797`).
- `assertGreenhouseState` bounds climate state (`invariants-extra.ts:1114`).
- Transplants: structure/crop/cell/batch/cash gates, ready window, one-time batch
  consumption, abandoned-planting restore, and transplant bonus consumed at crop
  completion (`transplants.ts#raiseTransplants`, `#useTransplantBatch`;
  `scheduler/index.ts:147,2380`; `crop-completion.ts:997`).
- Postharvest: line capital, per-kind uniqueness, daily capacity from retained day
  keys, partial intake, collision-safe `*-GRADED` ids, dated 7-day shelf life,
  `postharvestProduceGrade` caps from lot truth, premium ledger, and a once-only
  Night write-down (`postharvest.ts#buildPostharvestLine`, `#processHarvestLot`,
  `#advancePostharvestNight`, `#postharvestProduceGrade`).
- Direct and specialty outlets enforce channel, standing, certification, grade,
  lot/unit and caller-price rules (`market-channels.ts#sell_direct`,
  `markets-specialty.ts#settle_specialty_contract`).
- No protected-cultivation enterprise margin symbol exists (exhaustive grep)
  (GRH-01).
- Energy/scout charges are silently skipped when cash is short (GRH-06).

## Not verified

- Any runtime outcome or profitability (not re-probed).
- Whether a fixed-seed 365-day protected cycle repays structure and line capital.
- Exact spray-window/REI behavior in a live work order (source-level owners only).
- Year-boundary durability of climate seams and graded lots in a live run.

## Queries used

- `grep` for the named `greenhouse-climate.ts`, `protected-cultivation.ts`,
  `transplants.ts`, `postharvest.ts` symbols and their callers.
- `grep "name: 'manage_greenhouse'|get_protected_structure_status|get_postharvest_status"`
  in `src/farmbench/tools`.
- `grep protectedEnterprise|greenhouseEnterprise|protectedMargin|...` in
  `src/farmbench`.
- `python3` inspection of `input-schema-fallbacks.json` for the greenhouse,
  transplant, postharvest and specialty tools.
- Direct reads of `greenhouse-climate.ts`, `protected-cultivation.ts`,
  `transplants.ts`, `postharvest.ts` (key regions), `registry/greenhouse.ts`,
  `labor-system.ts` Night pass, `invariants-extra.ts#assertGreenhouseState`.

## Environment

Workspace `/workspace/farmer-bench` was fully readable; no EIO was encountered.
`lat search` returned no results in this environment, so direct reads and `grep` were
used.

## Evidence summary

The protected-cultivation stack is implemented end-to-end in source (structures,
climate Night pass, disease settlement, transplants, postharvest, sale gates,
invariants). The High gap is economic: no protected margin or capital-repayment
view, and no fixed-seed run establishes viability. The Low gap is billing honesty
when cash is short.
