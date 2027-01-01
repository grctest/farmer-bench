# The colostrum-and-neonatal farmer — agentic readiness audit

Audit of `prompts/scenario-prompts/67-colostrum-neonatal-farmer.md` against the
current tree on **2026-12-29**. Source-first pass; no prior audit was used to
establish status, only the resolved/open notes supplied in the prompt.

## Post-implementation verdict (2026-12-30)

**Fully functional**

Every finding in `findings-and-fixes.md` (CN-D, CN-G, CN-H, CN-I, CN-J, CN-K,
CN-L, CN-M, CN-N, CN-O, CN-P, CN-Q, CN-R) is implemented in the current tree and
covered by targeted regression tests in
`tests/unit/agent-readiness-v6-colostrum-neonatal.test.ts` (23 pass, 0 fail).
The colostrum window is two days, colostrum feeding settles through the ledger,
per-head copper withdrawal reaches the herd/product gates and the status
readout, `lambing_prep` is live and billed once, assisted births roll dam-side
dystocia risk and ewe litter, and the `assist_birth` method ladder keeps
`section` strictly above `vet`.

- **Technical support:** Fully functional — all 13 findings implemented and
  verified; focused suites green.
- **Economic result:** not re-probed through the public dispatcher in this pass;
  the colostrum replacer cost, vet residual risk and copper withdrawal are
  source-verified and unit-tested. See `verification.md` for exact commands.

The original audit verdict and evidence below are preserved as the
2026-12-29 baseline.

## Verdict (2026-12-29 audit, historical — superseded by the post-implementation verdict above)

**Partially functional**

The whole neonatal tech-tree is wired through the public tool surface — colostrum,
minerals, copper toxicity, dystocia, weaning and settlement — but the audit found
one High compliance gap (per-head copper withdrawal is invisible to the herd-level
withdrawal gates), one High dead capability (`lambing_prep` charges 6,000 ¢ and
nothing reads the persisted `lambingKitReady`), one Medium unattributed survival
intervention (CN-D, still open), and a risk-consistency gap between assisted and
automatic calving.

- **Technical support:** Partially functional — all stage tools exist, validate,
  dispatch, mutate state, settle through the ledger and survive the invariant gate
  (source-verified); two gates and one paid path have real defects.
- **Economic result:** Not re-probed. No fixed-seed dispatcher run was executed
  (no operator authorization for a probe). Successful helm of the colostrum window
  is currently **free** (CN-D) and therefore cannot move cash or NAV, and the
  missed-window mortality penalty is a bounded ~0.4 % of one calf over the window
  (see `07-profit.md`).

## Evidence convention

| Label | Meaning |
|---|---|
| **source-verified** | Re-derived from the current file + symbol cited in this pass. |
| **committed-artifact** | A committed test or dated artifact states it; not re-executed. |
| **runtime-probed** | Executed through the fixed-seed public dispatcher. **None in this pass.** |
| **historical** | Prior report claim kept only as a lead. |

"Direct helper check" = a Bun process calling a pure exported engine helper (never
the dispatcher). It confirms arithmetic, not `availableToolsForState` / dispatch.

## Evidence summary

| Check | Result |
|---|---|
| Stage documents | 7 of 7 |
| Registry entries resolved (`give_colostrum`, `manage_livestock`, `get_herd_status`) | 1 each, 0 duplicate names |
| Provider-visible `give_colostrum` schema admits `herd_id/herdId`, `calves`, `litres`, `litresPerCalf` | source-verified + direct validation check |
| Colostrum window arithmetic | direct helper check: open at age 0/1/2, closed at 3 (finding CN-I) |
| Open finding carried forward | CN-D (Medium) confirmed at its current owner |
| Resolved findings CN-A…CN-F re-checked | all present at current symbols |
| Runtime probe | not performed (no authorization) |

## Report contents

- [verification.md](verification.md) — method, anchors, environment, re-probe recipe
- [01-orientation.md](01-orientation.md) — `get_herd_status` / `get_observation`
- [02-colostrum.md](02-colostrum.md) — `give_colostrum`, window, reserve, mortality
- [03-minerals.md](03-minerals.md) — deficiency recovery and Night balancing
- [04-copper-safety.md](04-copper-safety.md) — sheep dosing, toxicity, withdrawal
- [05-dystocia.md](05-dystocia.md) — assisted and automatic calving
- [06-survival-accounting.md](06-survival-accounting.md) — births through weaning
- [07-profit.md](07-profit.md) — timely / missed / poisoned / unassisted comparison
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regressions

## Run identity used for any fixed reference

`seed=1`, `rulesetId=realism_v1`, opening `standard` (`CANONICAL_OPENING_ID`),
`horizon=365` days / 1,460 ticks, `livestockDetail` **defaults to `individual`**
(`resolveLivestockDetail`). "standard herd detail" means `livestockDetail: 'herd'`
(aggregate herds only). Nothing below was executed through the dispatcher.

## Scope guardrails honoured

No mate selection, grower-ration, health-programme or price-strategy audit.
No source, test, catalog, config or `lat.md/` file was modified.
