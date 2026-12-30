# 08 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that publication is
gated by V1–V9 and sufficient dominance, or is the seam cosmetic?

## Probe: fixed-seed 365-day season (seed 1)

Command (recorded in `probes/probe-season-seed1-365.err`):

```
bun run farmbench season --season probe-seed1-365 --provider mock --seed 1 \
  --runs 1 --days 365 --data-dir /tmp/rps-probe/data365 \
  --committed-at 2026-12-30T00:00:00.000Z --manifest-at 2026-12-30T00:00:00.000Z
```

Result: exit 1.

```
Season validity evidence failed: ENOENT: no such file or directory, scandir '/tmp/rps-probe/data365/results'
```

The failure comes from `loadRunResultRecords`
([src/farmbench/runner/results.ts:997](/workspace/farmer-bench/src/farmbench/runner/results.ts:997))
called at [src/farmbench/season/cli.ts:298](/workspace/farmer-bench/src/farmbench/season/cli.ts:298),
because no attempt ever wrote a result card.

The season journal (`probes/probe-season-seed1-365.progress.jsonl`) shows why:

```
"status":"failed","failureClass":"harness_error",
"message":"Invalid run result record: /score/opening must NOT have additional
properties; ... /score/terminal must NOT have additional properties; ...
/score/openingBases/holding must NOT have additional properties; ..."
```

Both the original attempt (`probe-seed1-365:mock-model:1:1`) and its replacement
(`...:replacement`) failed the same way, with `archivePath: null` and
`excludedFromRanking: true`.

## Root cause (runtime-probed)

The NAV breakdown emitted by the engine
([src/farmbench/engine/scoring.ts:105](/workspace/farmer-bench/src/farmbench/engine/scoring.ts:105)
and `:107`) contains `fieldTileNavCents` and `npcCapacityAdjustmentCents`, but
`NavBreakdownSchema` ([src/farmbench/runner/results.ts:94](/workspace/farmer-bench/src/farmbench/runner/results.ts:94))
does not allow them (`additionalProperties: false`). Probe
`probes/probe-schema-drift.seed1.out` names both:

```
"extraOpeningKeys": ["fieldTileNavCents", "npcCapacityAdjustmentCents"],
"extraTerminalKeys": ["fieldTileNavCents", "npcCapacityAdjustmentCents"],
"validation": { "ok": false, "message": "Invalid run result record: ..." }
```

The same drift breaks the existing suite: `bun test tests/unit/season/orchestration-report.test.ts tests/unit/engine/enh-slice-24b.test.ts`
→ 12 pass, 4 fail, with the same `validateRunResultRecord` error
(`probes/probe-season-tests.out`).

## What this means for the publication seam

- **The seam is not cosmetic — it is blocked earlier.** Since no result card or
  archive is written, no season report can be built, `collectSeasonEvidence`
  never sees an archive, and the V1–V9 publication decision is never reached on
  a real fixed-seed year.
- **The gate logic itself is live and fail-closed** where it can be reached:
  `farmbench publish` on a four-seed dominance-only evidence file exits 1 with
  `allowed: false` and `gates failed: V1,V2,V3,V4,V5,V6,V8,V9,V13,V10,V11`
  (`probes/probe-publish-minimal.summary.json`). V7 passes with 4 seeds and
  recomputes `match`.
- **The release loop is also blocked at two more points** before/at the
  validity steps: the calibration step rejects `--report-only --evidence-out`
  (stage 02), and `validity:gates --collect` cannot satisfy V10 because no
  verifier is supplied (see [findings-and-fixes.md](findings-and-fixes.md) F4).
  `bun run validity:gates --collect` also did not finish within a 300 s probe
  timeout, and the 365-day scripted `farmbench run` did not finish within 120 s
  — so full-year runtime evidence was not obtained in this session.

## Fix (root cause)

Add the two optional keys to `NavBreakdownSchema` in
[src/farmbench/runner/results.ts:94](/workspace/farmer-bench/src/farmbench/runner/results.ts:94):

```ts
fieldTileNavCents: Type.Optional(MoneySchema),
npcCapacityAdjustmentCents: Type.Optional(MoneySchema),
```

Then re-run the seed-1 365-day season to confirm the attempt settles (or fails
with a real farm outcome rather than `harness_error`) and the report/validity
path becomes observable.

## Status

- Evidence class: `runtime-probed` (seed-1 CLI season + schema probe + tests) +
  `source-verified` (caller chain)
- Outcome: the fixed-seed year produces no settled result — the publication
  seam is unimplemented end-to-end because settlement fails first

