# The flower-cull-compost farmer — agentic-readiness re-audit (sales lens)

**Verdict: cull boundary cash-honest on the live path; disposal routes and rejection quality are the gaps.** Grades are stamped from state, cull cannot be sold for cash, and cull cannot be donated for standing after the current fixes. The remaining gaps are a missing flower-cull compost/waste route and a safety rejection misclassified as a harness error.

## Scope and method
Read root `README.md` and all non-test `lat.md/` docs (no `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`), then traced every section-3 stage and every named section-4 symbol to its definition and all callers in current `src/farmbench/`. Every gap was re-verified; findings that the current source no longer supports are marked resolved. The prior no-probe limitation is closed on this re-run; the required two-seed diff was partially covered (seed 1 rejection probes plus a second-seed sale probe on lens 59).

## Evidence standard (re-run, current source)

Every claim below carries one of three labels:

- **source-verified** — exact `src/farmbench/...` symbol plus its live-caller chain in current `src/` (checked on this re-run, not inherited from the prior sweep).
- **runtime-probed** — a fixed-seed (`--seed 1`) dispatcher or scripted-year probe run on this re-run. The probe harness is `node --import /tmp/opencode/register.mjs /tmp/opencode/<probe>.ts`; the loader shims `bun:sqlite` to Node's built-in SQLite and supplies the `Bun` globals used by catalog loading. No workspace source, config, test or golden artifact was modified by the harness, and no live model provider was invoked.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` read as committed evidence only; the corresponding scenario was also **runtime-probed** again this re-run where noted.

Prior-sweep findings that the current source no longer supports are marked **NOW-FIXED** in `findings-and-fixes.md` and removed from the active severity list. Stale prompt premises are recorded as Info, never as defects.

## Probe commands used on this re-run

- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe60.ts`
- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe60b.ts`
- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe59.ts`

## Document index

| Stage | Document | One-line status |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Stage 1 — Orientation — Lot grades and vase life are observable, but cull-specific compost/waste/donation state is thin and a fresh observation has no cull-disposal slice. |
| [stage-2-grade-routing.md](stage-2-grade-routing.md) | Stage 2 — Grade routing — A cull grade is stamped from lot state and cannot be relabelled as a sound bunch by a caller at sale time. |
| [stage-3-no-cash-for-cull.md](stage-3-no-cash-for-cull.md) | Stage 3 — No cash for cull — A cull lot cannot settle for cash: the dedicated `flower_cull` sale channel was removed and the live sale path refuses cull explicitly. |
| [stage-4-compost-boundary.md](stage-4-compost-boundary.md) | Stage 4 — Compost boundary — Compost is real and mass-bounded, but its feedstock is stored herd/manure only — flower cull has no compost route. |
| [stage-5-waste-duty-gate.md](stage-5-waste-duty-gate.md) | Stage 5 — Waste duty gate — Waste duties charge real cash/standing but have no flower-cull duty kind, and one expiry helper has no production caller. |
| [stage-6-donation-boundary.md](stage-6-donation-boundary.md) | Stage 6 — Donation boundary — An unsound cull lot is now blocked at the food-bank outlet, but the rejection surfaces as a harness error instead of the named `UNSOUND_LOT` code. |
| [stage-7-catalog-and-tool-wiring.md](stage-7-catalog-and-tool-wiring.md) | Stage 7 — Catalog and tool wiring — There is no flower-cull product or compost feedstock record; the nearest owners are the existing `cut_flowers` lot seam and the manure/compost path. |
| [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Stage 8 — Settlement and evidence — No cull cash is minted on the live path, but the committed season lane is a priced proxy and the required two-seed rejection diff was not part of it. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked, source-verified and runtime-probed. |

## Top findings

- F-01 (Medium): no flower-cull compost feedstock route.
- F-02 (Medium): no flower-cull waste duty; `expiredProductApplied` has no caller.
- F-03 (Medium): cull donation rejects as HARNESS_ERROR, not `UNSOUND_LOT`.
- F-04 (Info): prompt premise of a missing cull grade is stale.
