# Invariant-violation probe — analysis only

Analysis of FarmBench's single fail-fast invariant gate under deliberately invalid state. **No source, rules, golden files, fixtures, or `lat.md/` files were modified.** Every proposed fix is prose only.

## Scope and method

- **Prompt:** `testing_prompts/13-invariant-violation-probe.md`, sections 1–6, executed in full.
- **Seed:** `1`, provider-free. No live model provider was called.
- **Grounding:** all non-test `lat.md/*.md` files (excluding `lat.md/tests/**`, `lat.md/.cache/**`) plus root `README.md`; `agent-readiness-v2/README.md` and the v2 findings of the crew, co-op, insurance, root-storage, greenhouse, identity-preserved, crops-only, and regenerative scenarios; `agent-readiness/findings-and-fixes.md` and `implementation-status.md`. `plans/` and `deferred/` were not read.
- **Reality check:** every symbol named in the prompt's section 4 was opened and traced with `read`/`grep`; exact lines are cited in the family documents.
- **Runtime evidence:** probe scripts live in `/tmp/opencode/invariant-violation-probe/` and were run with `/workspace/.tools/bun` (Bun 1.4.4; `bun` is not on `PATH` in this shell). They build invalid state by `structuredClone` + direct mutation, or push state toward invalid configs through `invokeTool`/`invokeBatch`. Probe output is quoted verbatim in the family docs; nothing is fabricated.
- **Guardrails:** home life/post-death succession out of scope; no invariant was removed or loosened; a correct rejection is a pass; states that survive in invalid form are recorded explicitly.

## Verdict table

Classification: **guarded** = every probed invalid form was rejected by exactly one named guard; **partial** = guards exist but a probed path bypasses/misattributes them, or the fallback is correct but silent; **unguarded** = probed invalid state survives the designated gate.

| Invariant family | Verdict | Representative guard / code | Key evidence |
|---|---|---|---|
| Hub gate | **partial** | `assertStateInvariants` rejects schema, ids, money, ledger, contracts, water date, storage unit (`TypeError` with one subsystem message) | `unsorted coverage runs` and `unknown work-order operation` survive the hub; `facade.#endPhase` validates night-only by flag but effect application still re-validates most ticks |
| Foundation | **partial** | `assertOrgHierarchy`: cycle and foreman↔foreman over-span fire; `assignReport` returns `MANAGER_NOT_FOREMAN` / `SPAN_EXCEEDED` | self-manager, unknown manager, non-foreman supervisor and a foreman's own over-span are healed/ignored by `managerFor` / the mis-targeted span check |
| Scheduler | **partial** | `assertCoverageInvariants` rejects unsorted/overlapping runs (`RangeError`); RLE cell cap emits one note when a sink is supplied | coverage runs are not validated by the hub; production callers pass no `onNote`, so the cap fallback is silent |
| Ledger | **guarded** (structural) / **partial** (semantic) | unbalanced, negative, duplicate-account and overflow postings rejected; `assertLedgerBalanced` rejects tampered totals | a balanced 50,000,000¢ posting passes: semantic money bounds must live in tools, not the ledger |
| Livestock / environment | **guarded** | `assertLivestock`, `assertHousingInvariants`, genetics 400 cap, manure storage/record checks all fired with one subsystem message | no probed form survived |
| Domains | **partial** | `assertDomainCapabilities` fires on the contrived `enabled && !present` case | guard has no call sites in `src/` and `enabled` is derived from the same state as `present`, so it is effectively dead/tautological on well-formed state |
| Recovery | **guarded** | dispatcher rejects with `VALIDATION_ERROR`/`UNKNOWN_TOOL`, `invokeBatch` rolls back on `!result.ok`, session remains usable | rejections are clean; invalid-but-OK states (e.g. contract variants) are the residual risk, not rollback |

## Summary

- **Held:** the hub's numeric/ledger/contract/water/storage checks, money overflow guards, unit quantization, quality clamps, genetics cap, notice-id dedup, housing/herd/apiary/manure checks, dispatcher boundary guards, and batch rollback.
- **Did not hold:** coverage-run validity and unknown operations at the hub; four org-hierarchy seam invalidities; the production visibility of the RLE fallback; and the reachability of the domain-capability guard.
- **Tree drift vs. the v2 audits:** several v2 "still-open" criticals are already fixed in the current tree (dry-run guard, `undefined` arg guard, sprayer `clean`, irrigation date, root-storage unit, HTA/basis/min-price contract normalization, force-majeure evidence, negotiated-price cap, non-crop loss cap). Findings below are stated against the **current** tree; v2 is cited as the historical record.
- No live provider was used; all probes exited normally. `lat check` was attempted as the post-task step; see the final response for its result.
