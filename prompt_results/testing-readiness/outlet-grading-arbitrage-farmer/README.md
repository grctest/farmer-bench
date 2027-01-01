# Testing prompt: The outlet-grading-arbitrage farmer

Audit report for `prompts/testing_prompts/35-outlet-grading-arbitrage-farmer.md`, re-derived on 2026-12-29 against the current tree. Fixed-seed dispatcher probes were run on seed `1`; no live model provider was invoked.

## Verdict

**Parity breach confirmed** — the shared settlement and grade-discount authorities are wired through every outlet, but the cross-outlet parity test is not clean:

- A `sell_direct` buyer pays full weight for wet grain (no shrink and no moisture dock), so the same 22% corn lot earns ~25% more NAV at the direct CSA than at the spot or elevator outlet.
- A withdrawal-active animal-product lot is refused by `sell_product`, `sell_direct` and `process_value_added_batch`, but is accepted by `donate`.
- The elevator applies bin-mixing and inspection-defect downgrades that `sell_spot`/`sell_direct` do not, so the same co-stored lot grades `sample` at the elevator and `grade_1` at spot.
- Legitimate hard refusals (`CROP_QUALITY_REFUSED`, `NO_CONTRACT`, `UNSELLABLE_CROP`) are not registered tool result codes, so the dispatcher rewrites them to `HARNESS_ERROR` and records a harness fault (which can fail the provider day / attempt).

## Implementation verdict (2026-12-31)

**All flagged parity breaches are now enforced.** F1–F8 are implemented and verified against the current tree
(see `findings-and-fixes.md#Implementation status`):

- `LOT_BLOCKED` is registered and `CROP_QUALITY_REFUSED`/`NO_CONTRACT`/`UNSELLABLE_CROP` surface as domain
  rejections with no harness fault.
- The direct channel applies the shared wet-lot dock (catalog drying gate, fee and scale shrink) to grain/oilseed lots.
- `donate` and neighbour trade refuse a withdrawal-active source herd with `WITHDRAWAL_BLOCKED`.
- One settlement-grade authority (including co-storage bin mixing and the fail-closed missing-moisture cap) governs
  spot, direct, elevator and quote paths; elevator receiving inspection is an explicit channel dock.
- `settle_elevator` refuses non-bushel lots and spot/direct compare against the catalog quote unit (`UNIT_MISMATCH`).
- The redirect names `sign_marketing_contract` for strict-contract crops, and spot overrides are refused/echoed.

No finding is left partially implemented. Residual items in the shared tree (17 unrelated unregistered codes and
fixture clock/schema failures in unrelated suites) are documented in `findings-and-fixes.md` and belong to other scopes.

## What was exercised

| Path | Evidence class | Result |
|---|---|---|
| One grade authority | `runtime-probed` + `source-verified` | Partial: haircut table is shared; two grade divergences found |
| Moisture and shrink | `runtime-probed` + `source-verified` | Breach: direct channel ignores moisture within the severe gate |
| Withdrawal parity | `runtime-probed` + `source-verified` | Breach: `donate` bypasses the herd withdrawal gate |
| Unit integrity | `runtime-probed` + `source-verified` | Flower/bunch gates hold; non-bushel root units are not checked at `settle_elevator` or against catalog quote units |
| No arbitrage | `runtime-probed` + `source-verified` | Breach: best cash comes from missing moisture gate and elevator-only downgrades |

## Report contents

- [verification.md](verification.md)
- [01-one-grade-authority.md](01-one-grade-authority.md)
- [02-moisture-and-shrink.md](02-moisture-and-shrink.md)
- [03-withdrawal-parity.md](03-withdrawal-parity.md)
- [04-unit-integrity.md](04-unit-integrity.md)
- [05-no-arbitrage.md](05-no-arbitrage.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Read only the non-test `lat.md` doc files plus the root `README.md` (no `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**`).
- Built a fresh engine state with `createRun({ seed: '1' })`; cloned the same persisted lot across outlets; dispatched real tools with `createSession` + `invokeTool`.
- Probes live in `/tmp/outlet_*.ts` and are summarised in `verification.md`; probe results are reproduced verbatim in the per-path documents.
- No source, test, catalog, config or `lat.md` file was modified.
