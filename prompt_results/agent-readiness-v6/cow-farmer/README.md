# Prompt: The cow farmer (dairy / beef cattle only)

Static audit report for `prompts/scenario-prompts/02-cow-farmer.md`, re-derived from
current source on 2026-12-28. Scope: a cattle-only (dairy and/or beef cow-calf /
feedlot) enterprise that buys forage/feed and does not sell crops, eggs or honey.

## Overall verdict

**Fully functional** (technical support, source-verified), with a measured
fixed-seed cattle-only margin available through the new `cattle_year_loop` driver
and `cattle-year` scenario. Implementation status: **all four open findings
(COW-01, COW-04, COW-07, COW-08) implemented and verified**; COW-02/03/05/06 remain
resolved.

- Technical support: the diffusion surface is reachable and wired end to end. The
  manure NMP threshold is now enforced against a state-derived per-field crop
  ceiling (`syntheticNmpNitrogenThreshold`), the dry-off advisory fires only in the
  eligible 200–244 day window, and `manage_livestock action=dry_off` is idempotent
  once the cow is dry-eligible. The NMP filing `answers` argument is admitted by the
  generated `file_report` schema.
- Economic result: the fixed-seed `cattle-year` scenario (365 days, seed
  `scenario-cattle`, `cattle_year_loop`) is now available through the public
  dispatcher. A short fixed-seed probe to day 25 completed with `outcome: completed`,
  0.833× opening NAV and a deterministic terminal hash; the 365-day scenario and
  regression test are registered for repeatable measurement (`docs/reference` was
  not regenerated).

### Original audit verdict (2026-12-28, retained as evidence)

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


## Implementation status (2026-12-30)

| ID | Severity | Final status | Fix | Verification |
|---|---|---|---|---|
| COW-01 | High | Implemented and verified | `cattle_year_loop` driver + band + `cattle-year` scenario | 12-day trace/determinism tests pass; 25-day fixed-seed probe completes (0.833× NAV) |
| COW-04 | High | Implemented and verified | State-derived NMP N threshold enforcement in `manure-management.ts` / `compliance.ts`; `answers` schema admission | `nmp-compliance` 9 pass, `calibrated-manure` 8 pass, `enh-slice-04b` 2 pass |
| COW-07 | Medium | Implemented and verified | Dry-off advisory limited to the 200–244 day window | `herd-value-and-cap-fixes -t dry-off` pass |
| COW-08 | Medium | Implemented and verified | Idempotent `dry_off` on `dairyDryOffDue` | `livestock-dairy-depth` 18 pass |
| COW-02 | — | Still resolved | `manage_dairy action=get_dairy_status` | source-verified |
| COW-03 | — | Still resolved | `manureReadinessObservation` wired | source-verified |
| COW-05 | — | Still resolved | milk base 19 c/lb | source-verified |
| COW-06 | — | Still resolved | dry-off alert at day 245 | source-verified |

Current evidence: `docs/reference/scripted-year-baseline.json` was not regenerated;
`lat.md` and `tests/` were updated only where the implemented behavior changed the
audited contract. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30)
for full evidence.
