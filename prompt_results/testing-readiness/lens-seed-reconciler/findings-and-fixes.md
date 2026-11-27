# Findings and fixes — lens-seed reconciler

Severity is relative to this audit's question: *do the published docs and the authoritative artifact agree about lens seeds, flags, deltas and hashes?* All fixes are **proposals only**; no code, artifact, or doc was edited.

## Ranked findings

### F-1 (HIGH) — `validity-evidence.md#Counterfactual lens harness` falsely claims only profitable seeds are graded

`lat.md/validity-evidence.md:15-19` says there is "a profitable-seed floor so no lens is graded on a losing seed" and that "seed 3 is profitable". The artifact (`docs/reference/scripted-year-baseline.json:14-45`) records `profitable: false` for all three seeds (seed 3 = −13,077,812c), and all 120 lens rows use seed 3 via `LENS_COUNTERFACTUAL_FALLBACK_SEED` (`src/farmbench/runner/scenario-library.ts:721,758-764`). `lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence:35` already states the accurate version.

**Proposed fix:** rewrite `lat.md/validity-evidence.md#Counterfactual lens harness` to mirror the remediation doc: the harness tries `['2','3','1']`, finds no profitable seed, and falls back to `'3'`; lens `pass` is a positive careful-minus-control delta, not a profitable baseline. Add an explicit sentence that all three published attempts are unprofitable. Do **not** regenerate the artifact to make a seed profitable.

### F-2 (HIGH) — Multiple other docs and two source comments repeat the profitable-seed claim

`lat.md/agent-readiness.md#V4 scenario sweep:89` cites seed 3 as "+1,315,119 cents" (artifact: −13,077,812) and gives seed-1 figures that match neither seed 1 nor seed 2 in the artifact; `lat.md/agent-readiness.md#V3 findings remediation:79`, `lat.md/remediation-state.md#Baselines:43`, and `lat.md/v6-remediation.md#Evidence and counterfactual lanes:9,11` say seeds 2–3 / seed 3 are profitable. Comments at `src/farmbench/runner/scenario-library.ts:717` ("ordered by verified profitability") and `:841` ("Published profitable seed reused…") are stale relative to `lensSeedProfitable` at `:748-756`.

**Proposed fix:** update each cited doc line to the artifact figures; change the two comments to "candidate seeds tried in order; none currently profitable" and "fixed fallback seed for persona lanes (currently unprofitable)". Keep the seed-selection code unchanged — its behavior is correct; only the labels are wrong.

### F-3 (MEDIUM) — `agent-readiness.md#Counterfactual lens coverage` claims 113 lenses; artifact and harness publish 120

`lat.md/agent-readiness.md:49-53` says "All 113 production, environmental and sales audit lenses" and "113 reproduced deltas", while `lat.md/validity-evidence.md:19` says 55 environmental + 58 sales = 113, but the artifact holds **120** rows and `COUNTERFACTUAL_LENS_IDS` is the registry used by `runAllLensCounterfactuals` (`scenario-library.ts:835`). The count in the doc is stale.

**Proposed fix:** set the doc count to the length of `COUNTERFACTUAL_LENSES` / the artifact (120), or make the doc reference the registry constant rather than a literal. Update `lat.md/validity-evidence.md#Counterfactual lens harness:15,19` consistently (it says 120 there, so the mismatch is confined to `agent-readiness.md`).

### F-4 (LOW / Design) — 120 lens rows collapse to 62 distinct terminal-hash pairs

Artifact-parsed: only 40 unique `carefulHash` and 42 unique `controlHash` values across 120 rows; 62 unique pairs. This is consistent with the documented proxy policy (advisory mechanics priced through the nearest live seam) but means the headline "120 lenses" overstates the number of distinct terminal states evidenced.

**Proposed fix:** publish a `proxy` flag on each artifact row (the in-memory result already carries it at `scenario-library.ts:825` and `publishLensCounterfactual:856+`) so readers can distinguish independent seams from proxied duplicates, and add a doc sentence in `lat.md/validity-evidence.md#Counterfactual lens harness` explaining that multiple lenses may share one priced proxy seam. Do not add private scoring rules to force distinct hashes.

## What held (do not regress)

- Artifact flags agree with `scoreFarmRun` profit definition (`scoring.ts:997-1003`) and the one-cent bidirectional floor; all three are correctly `false`.
- `lensMetric` and `pass: delta > 0` (`scenario-library.ts:766-785,821-825`) produce positive deltas on all 120 published rows (min 4,946).
- Every published row has `carefulHash != controlHash`; seal/archive verification hooks remain source-verified (`counterfactual.ts`, `archive.ts:250-257`).
- Publication gates are evaluated from evidence objects (`validity/gates.ts:188`, `evidence.ts:49`) and fail closed on missing verifiers.

## Validation performed

- Seven documents written under `testing-readiness/lens-seed-reconciler/`; no other file changed.
- Artifact values were obtained with Python `json.load` (**artifact-parsed**), not by replaying lenses. Code findings are **source-verified**. **No runtime probe was executed** — Bun is not on `PATH` and Node 26 TS imports failed intermittently with `EIO`. No live provider was called.
