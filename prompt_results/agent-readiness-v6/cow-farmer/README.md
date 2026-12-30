# Prompt: The cow farmer (dairy / beef cattle only)

Static audit report for `prompts/scenario-prompts/02-cow-farmer.md`, re-derived from
current source on 2026-12-28. Scope: a cattle-only (dairy and/or beef cow-calf /
feedlot) enterprise that buys forage/feed and does not sell crops, eggs or honey.

## Overall verdict

**Partially functional** (technical support), with the economic result
**not verifiable from source**.

- Technical support: the diffusion surface is reachable and mostly wired end to end.
  All 41 source anchors resolve, the four phases and the `realistic_v1` /
  `livestockDetail: cohort|individual` run option exist, and the live cattle paths
  (buy → feed → breed → calve → milk → manure → sale) each have a registered tool,
  a handler, a Night caller, a persisted seam and an observation. Several loops are
  only partially effective: the manure NMP threshold has no enforcement
  (`SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT = 'disabled'`), the dry-off alert advertises a
  tool that refuses the cow while dry, and the herd `dry_off` action cannot be used
  from day 245 to 305 because the tick already stops milking at that point.
- Economic result: **not verifiable**. No fixed-seed, cattle-only 365-day run exists.
  The only committed 365-day fixed-seed reference (`docs/reference/scripted-year-baseline.json`)
  is a mixed crop + layer script and is unprofitable on all three seeds
  (-23,045,970 / -27,508,202 / -16,597,981 cents). Source alone cannot establish
  whether a 305-day lactation, calf-to-finish cycle or replacement path pays back
  inside 365 days.
- Runtime behaviour: **not re-probed** (no fixed-seed dispatcher probe was run in this
  pass; the audit prompt makes that optional and subject to operator authorization).

Evidence classes used: **source-verified** (current tree), **committed-artifact**
(`docs/reference/scripted-year-baseline.json`), **historical** (previous audit
finding ids carried forward). No claim in this report is `runtime-probed`.

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors (section 3/4 lists + current notes) | 41 checked, 0 missing |
| Cited `lat.md` files | 17 checked, 0 unresolved |
| `manureReadinessObservation` exported | no (internal to `observe.ts`) |
| Zero-caller or missing-symbol anchors | 0 |
| Fixed-seed cattle-only 365-day reference | none exists |
| New findings this pass | 4 (1 High carried open, 1 High new/enforcement, 2 Medium) |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-acquisition.md](02-acquisition.md)
- [03-reproduction.md](03-reproduction.md)
- [04-feeding-and-health.md](04-feeding-and-health.md)
- [05-milk-and-growth.md](05-milk-and-growth.md)
- [06-manure-and-compliance.md](06-manure-and-compliance.md)
- [07-sale.md](07-sale.md)
- [08-profit.md](08-profit.md)

## Method

- Every `src/...ts#symbol` in the prompt was verified for file presence, symbol
  presence, export status and identifier occurrence count across `src/` (see
  [verification.md](verification.md)).
- Traces were built from `TOOL_REGISTRY` → `availableToolsForState` /
  `exportToolSchemas` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` →
  handler → engine mutation → Night caller → observation → ledger/scoring → invariants.
- No source, test, catalog, config or `lat.md/` file was modified.

## Findings (summary, ranked)

| ID | Severity | Status | Title |
|---|---|---|---|
| COW-01 | High | open | No fixed-seed cattle-only 365-day margin; only mixed reference is unprofitable |
| COW-04 | High | half open | Synthetic NMP threshold enforcement still `disabled` (disclosure added) |
| COW-07 | Medium | open | Dry-off alert fires all 60 dry days naming a `dry_off` action that then rejects |
| COW-08 | Medium | open | `shouldDryOff` / tick dry-off and `dry_off` action use different boundaries |
| COW-02 | — | resolved | Dairy status discovery (`manage_dairy action=get_dairy_status`) |
| COW-03 | — | resolved | Manure readiness observation merged with enabling tools |
| COW-05 | — | resolved | Milk settle base now matches the calibrated Class III midpoint |
| COW-06 | — | resolved | Dry-off alert now uses `dairyDryOffDue` (day 245), not day 305 |

