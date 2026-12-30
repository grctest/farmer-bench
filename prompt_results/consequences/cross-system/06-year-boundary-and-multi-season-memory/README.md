# Consequence audit — year boundary and multi-season memory

Static audit of the prompt `prompts/consequences/cross-system/06-year-boundary-and-multi-season-memory.md`, re-derived from the current tree on 2026-12-28. The report is source-first: all behavioural statements are read from `src/farmbench/**`, the knowledge graph in `lat.md/`, and the repo root `README.md` / `CHANGELOG.md`. This audit does **not** modify `src/`, tests, catalogs, configuration, `lat.md/`, or the README.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat seeds `2` and `3` for the 730-day continuation claim) |
| Ruleset | `realism_v1` (single forced ruleset; zones and 1 m grid always on) |
| Opening scenario | `standard` |
| Observability / detail | `full` / `herd` |
| Perturbation | `baseline` |
| Difficulty / stance | `standard` / `pragmatist` |
| Horizon | `365` days default; `730` days for every carryover claim |
| Runtime probing | **Not authorised and not performed** |

## Evidence classes

| Class | Meaning in this report |
|---|---|
| `source-verified` | The claim was checked against the current source file and symbol, and the caller/reader chain was traced. |
| `committed-artifact` | The claim rests on a committed shipped file (catalog JSON, manifest, changelog, or a committed test) rather than a live run. |
| `runtime-probed` | Would require a fixed-seed public-dispatcher run. **None were executed in this pass.** |
| `historical` | Comes from a prior audit or prior prompt text; used only to seed probes and never to establish current status. |

## Verdict

- **Overall: Partially functional (source-verified).**
- **Technical support: Partially functional.** The core multi-season memory surfaces are persisted, read after the 365-day rollover, and priced into grading, grading gates, standing, payables and NAV. Five concrete defects remain in the boundary plumbing (one Low carried forward, two Medium, two Low).
- **Economic result: Not verifiable.** No fixed-seed public-dispatcher probe was authorised, so next-year yield, grade, buyer terms, payable wall and terminal payout deltas cannot be measured in this pass. The source-derived cost and valuation paths are traced in the gate documents and causal matrix.

## Execution summary

| Gate | Result | Class |
|---|---|---|
| 1. Triggerable and reachable | **Pass** | source-verified |
| 2. Immediate and stateful | **Pass** | source-verified |
| 3. Progressive and bounded | **Partial** | source-verified |
| 4. Propagating | **Pass** | source-verified |
| 5. Persistent | **Partial** | source-verified |
| 6. Observable and actionable | **Partial** | source-verified |
| 7. Recoverable at real cost | **Pass** (source; once-keyed payments) | source-verified |
| 8. Valued and refused correctly | **Partial** | source-verified |
| 9. Settled and durable | **Pass** (source; basis and once-key split) | source-verified |
| 10. Repeatable and economical | **Not verifiable** | source-verified source path only |

## Coverage caveats

- The audit is **source-only**. Every finding names the exact symbol and the exact fix, but performance, determinism over 730 days at seeds 2/3, and terminal payout arithmetic were not re-probed.
- `lat.md/web-client.md` was reviewed for reporting surfaces but the browser client is not an agent mutation path and is not a claim source for engine persistence.
- `lat.md/tests/**` and `lat.md/.cache/**` were excluded per the prompt; test files were read only where they supplied a caller reference (never executed).
- `prompt_results/**` was consulted only as historical material; no prior verdict or finding was accepted without re-verifying it in current source.
- `assertFrostHarvestGateParity` was already reported as a zero-caller export by the prior audit in this folder; it is re-verified as still open (F-01).

## Reports

- [verification.md](verification.md) — anchor table, boundary assertions, explicit non-re-probe statement.
- [findings-and-fixes.md](findings-and-fixes.md) — F-01…F-05 with exact fixes and regression pairs, plus "Resolved since prior audit".
- [causal-chain-matrix.md](causal-chain-matrix.md) — baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows.
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) … [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md) — one trace tuple per gate.
