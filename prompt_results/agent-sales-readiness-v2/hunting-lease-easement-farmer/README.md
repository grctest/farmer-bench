# Audit pack index — hunting lease / easement farmer

Re-run against current `src/` and `lat.md` (2026-11-28). This pack fully replaces the previous stale content. Lens: annual conservation easements and hunting leases pay into named ledger accounts, remove acres from cropping, enforce duty days and claw back on early exit.

**Verdict: MOSTLY WORKS.** Enrollment, termination, acre removal and duty clawback are real mutations on the same clock, but the prompt's premises about both ledger accounts and hunting-lease acre removal do not match the published table, the clawback is cash-capped, and the registered land-enterprise lens is absent from the committed artifact.

## Evidence legend

- **source-verified** — direct source read with caller chain.
- **runtime-probed** — fixed-seed CLI probe attempted; result recorded.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`.

Probe command for every stage: `bun src/farmbench/cli.ts run --seed 1` (fixed seed 1). **Runtime status:** `bun` absent; Node 26 cannot load `bun:` imports (`ERR_UNSUPPORTED_ESM_URL_SCHEME`), so no fresh dispatcher delta was produced.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Enrollment | [stage-2-enrollment.md](stage-2-enrollment.md) | works / doc mismatch |
| 3 Acre removal | [stage-3-acre-removal.md](stage-3-acre-removal.md) | works for easement only |
| 4 Termination | [stage-4-termination.md](stage-4-termination.md) | works / cash cap |
| 5 Outcome | [stage-5-outcome.md](stage-5-outcome.md) | evidence gap |

Findings: [findings-and-fixes.md](findings-and-fixes.md) — 4 findings (1 Medium / 3 Low), plus now-fixed items.

## Grounding docs

`lat.md/land-water.md#Reconsidered land enterprises`, `lat.md/land-water.md#Leases`, `lat.md/crops.md#Crop development`, `lat.md/finance.md#Ledger`, `lat.md/tool-catalog.md#Crop and animal expansion`.
