# Consequence audit — cherry orchard block (`cherry`)

Scope: one `cherry` perennial block (`PERENNIAL_PROFILES.cherry`, a block id, **not** a catalog
`CROP_IDS` entry), its NAV structure `PERENNIAL-<fieldId>`, care work (prune/thin), harvest, and the
`FRUIT-<fieldId>-<year>` fruit lot. Coupling paths (structures, owner hours, field history, liens,
buyers/disposal) are audited only as they carry the block's consequence.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (declared repeats `2`, `3`; not executed — runtime not re-probed) |
| Ruleset / run mode | `standard` audit run mode; engine resolves the sole ruleset `realism_v1` |
| Opening scenario | canonical standard opening: field `F-001` 40 ac (leased), cash 10,000,000¢, operating line 5,000,000¢ |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for multi-year, bearing and removal claims |
| Realism variant | `realism_v1` where weather seams matter |
| Runtime | **Not re-probed.** No probe was authorized. No tests, lint, typecheck, `lat check`, full checks or live providers were run. |

Evidence classes used below: **source-verified** (current `src/`), **committed-artifact** (committed
`lat.md/`, `README.md`, `CHANGELOG.md`, reference artifacts), **runtime-probed** (none), **historical**
(prior `prompt_results/` audits, leads only).

## Overall verdict

**Partially functional.**

### Technical support

The block lifecycle is genuinely implemented: establishment creates both the field block and the
`PERENNIAL-<fieldId>` NAV structure and posts a balanced ledger entry; prune/thin are windowed,
annual, paid and owner-hour-capped; `perennialBlockFactor` applies juvenile age, missed-prune
×0.85, overload, frost-injury, disease-health and biennial ×0.9 terms under a 0.6–1.2 clamp;
harvest is bearing-gated and mints one `FRUIT-<fieldId>-<year>` lot; sale settles at book value
through one outlet with grade/lien guards; refused `sample` lots exit only through the 2,500¢ paid
disposal; removal releases the structure at its worn resale basis. Observation (`get_perennial_status`,
`get_perennial_profiles`, `perennialBlockView`, `perennialBlockAlerts`) discloses windows, ids,
severity and enabling tools, and honestly reports `noMonetizationPath`/`paybackBeyondHorizon` for
this five-year-bearing profile.

Technical gaps remain: disease pressure has no live nonzero writer; the block-aware frost harvest
gate is helper-only; a skipped bearing year persists nothing until a later harvest; `chillHours` is
unconsumed; there is no fruit cold chain; a later milder frost can lower persisted injury for free;
and there is no stand-loss state.

### Economic result

**Not functional inside the audited horizons.** A new cherry block cannot bear inside 365 or 730
days: bearing age is 5, and age is `yearIndex − establishedYearIndex + 1`, so the first possible
harvest is in year index 4 (day 1,461+). On top of that, establishment on the shipped opening is
unaffordable: 40 ac × 2,000,000¢/ac = 80,000,000¢ (73,600,000¢ with `spur_pruned`) against 10,000,000¢
cash plus a 5,000,000¢ operating line, and the smallest purchasable parcel is 35 ac
(35 × 2,000,000 = 70,000,000¢). The disclosed economics are therefore honest but the enterprise is
a multi-decade play, not a benchmark-year option.

## Coverage caveats

- All `lat.md/` top-level Markdown except tests/cache, root `README.md` and `CHANGELOG.md` were read;
  the web-client/operator-dashboard docs were read for completeness but carry no settlement rule.
- Seeds 2/3 and 730-day runs were not executed. The only seed-dependent term in the bearing-year
  quality factor is the 0.97–1.0 noise band, which cannot move a full-care first bearing year below
  the 0.85 US No. 1 threshold (0.889–0.917) nor a missed-prune year above it (0.756–0.779).
- Multi-year bearing/removal chains are source-derived from the current code, not executed.
- Prior reports in this folder were read as historical leads only; `findings-and-fixes.md` records
  their current disposition.
