# Testing prompt: The forward-floor farmer

Audit of `prompts/testing_prompts/32-forward-floor-farmer.md` against the current source tree and a fixed-seed (`--seed 1`) dispatcher probe. Re-derived 2026-12-29. Implementation status appended 2026-12-31.

## Overall verdict (after implementation)

**PASS — every check is now enforced and reachable through the public tool surface.** Terminal clamping, ignored-argument disclosure, receivable truth, the buyer-default haircut (now produced by a state-derived buyer solvency check in deferred-pay settlement), permanent standing/blacklist persistence, and a registered (`BUYER_BLACKLISTED`) re-sign rejection with no harness fault all pass. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31) and [verification.md](verification.md#implementation-verification-2026-12-31).

| Check | Final verdict | Evidence |
|---|---|---|
| 1. Term band clamp | **PASS** — `FORWARD_TERM_BANDS` clamps forged floor/basis to ±10% / ±50 c/bu | `runtime-probed` |
| 2. Ignored args | **PASS** — clamped and unused floor/basis keys are echoed by the engine itself, not only the wrapper | `runtime-probed` + `unit` |
| 3. Default haircut | **PASS** — `buyerSolvencyFailed` stamps `buyer_default:<id>` when a buyer's recorded delivery standing is below 40; 50% haircut, blacklist, standing hit and reputation hit fire end-to-end | `runtime-probed` + `unit` |
| 4. Receivable truth | **PASS** — no contract or receivable posts at a forged value | `runtime-probed` |
| 5. Standing persistence | **PASS** — marker/blacklist survives a re-sign and phase boundary; re-sign returns registered `BUYER_BLACKLISTED` with zero harness errors; score-band and alias blacklists are enforced at signing | `runtime-probed` + `unit` |

## Overall verdict (original audit, 2026-12-29)

**FAIL — term-band clamping, ignored-argument disclosure and receivable truth pass; the buyer-default haircut is unreachable and a blacklisted re-sign returns a harness fault.**

| Check | Verdict | Evidence |
|---|---|---|
| 1. Term band clamp | **PASS** — `FORWARD_TERM_BANDS` clamps a forged floor (`999999`) to `529` c/bu (±10% of the 481 c/bu offer) and a forged basis (`9999`) to `±50` c/bu | `runtime-probed` |
| 2. Ignored args | **PASS** — clamped and unused floor/basis keys appear in `ignoredArgs`; the engine term is in `priceCentsPerUnit` / `appliedFloorCentsPerUnit` / `appliedBasisCentsPerUnit` | `runtime-probed` |
| 3. Default haircut | **FAIL (unreachable)** — `BUYER_DEFAULT_HAIRCUT_PCT` works when a `buyer_default:<id>` marker is present (50% haircut, blacklist, standing -25), but no public tool or simulation path writes that marker | `runtime-probed` + `source-verified` |
| 4. Receivable truth | **PASS** — no contract or receivable posts at the forged value; deferred-pay receivable = 10 × 460 = 4600 c, min-price delivery settles at the clamped 529 c/bu | `runtime-probed` |
| 5. Standing persistence | **FAIL (partial)** — the marker/blacklist survives a phase boundary, but a re-sign attempt after a buyer default is classified `HARNESS_ERROR` (unregistered `BUYER_BLACKLISTED`), and a score-band-blacklisted buyer can still sign | `runtime-probed` + `source-verified` |

## Evidence classes

- `source-verified` — read from the current `src/` and `lat.md/` files.
- `runtime-probed` — reproduced against the local dispatcher with seed `1`; no live model provider was invoked.
- `doc` — stated by the cited `lat.md` document.

## Report contents

- [verification.md](verification.md) — probe commands, source anchors, evidence table
- [01-term-band-clamp.md](01-term-band-clamp.md)
- [02-ignored-args.md](02-ignored-args.md)
- [03-default-haircut.md](03-default-haircut.md)
- [04-receivable-truth.md](04-receivable-truth.md)
- [05-standing-persistence.md](05-standing-persistence.md)
- [06-path-min-price.md](06-path-min-price.md)
- [07-path-basis.md](07-path-basis.md)
- [08-path-forward.md](08-path-forward.md)
- [09-path-deferred-pay.md](09-path-deferred-pay.md)
- [10-path-hta.md](10-path-hta.md)
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes

## Method

- Seed fixed to `1`; starting clock `yearIndex 0, day 1, morning`; corn spot `460` c/bu; forward offer `481` c/bu.
- Probes run through `createRun` + `createSession` + `invokeTool` from `src/farmbench/runner/dispatcher.ts`.
- Delivery and payment days were reached by setting `state.clock` with `clockAtTick` and calling the `end_phase` tool, so market-system ticks and `settleDueForwardContracts` run through the dispatcher.
- The `buyer_default:<contractId>` marker was seeded only in the probe state (as the unit tests do) because no public workflow writes it; the injection is called out in [03-default-haircut.md](03-default-haircut.md).
- Probe scripts were kept outside the repository (`/tmp/fff-probe/`); no source, test, catalog, config, `lat.md/` or golden file was modified.
- The prior report files in this folder were overwritten; no `prior/` or `probes/` folder was created or touched.

