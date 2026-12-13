# Verification

## Method

1. Read the design docs named by the prompt: `information-programs.md`
   (Professional consultations, Advice and rumours, Information dating),
   `compliance-trade.md` (Employment compliance and PPE, Specialty contracts),
   `marketing-channels.md` (Specialty contracts, Elevator and freight),
   `community-welfare.md`, `events-markets.md`, `finance.md`, `finance-night.md`,
   `enterprise-economics.md`, plus `README.md` and `CHANGELOG.md`.
2. Re-derived current reality from source before consulting any prior audit:
   `src/farmbench/engine/consultation.ts` (read in full), the consultation tool
   registry, `src/farmbench/tools/registry.ts` (registration/alias/export
   paths), the sale handlers that call `contractReviewBlock`, and the payroll
   handler that calls `unionRepLabourBlock`.
3. Searched every named helper for callers (grep over `src`), and checked the
   state invariant `assertConsultationState`.

## Evidence classes used

| Claim | Class |
| --- | --- |
| Tool schema, registration, handler wiring, engine mutations, callers | source-verified |
| Fees, lags, accuracy, caps, staleness window | source-verified (constants) |
| Any claim that a 365-day strategy is profitable | NOT MADE - no run executed |
| Any claim that a specific dispatcher call succeeds at runtime | NOT MADE - runtime not re-probed |

## Not re-probed

Per batch rules, no test suite, check chain, dispatcher probe or live model
provider was run. Runtime behavior is marked **not re-probed**. The audit frame
(seed `farmbench-audit-111`, standard ruleset, standard opening, 365 days) is
declared for reproducibility of a future probe, not executed here.

## Environment

- Workspace: `/workspace/farmer-bench` (read-only for this audit except the
  target folder).
- No EIO (Input/output error) was encountered on any path read.
- `rg` (ripgrep) is not installed in the environment; the built-in grep tool was
  used instead. This is an environment detail, not a source finding.

## Design-doc map note

The prompt names `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`,
`lat.md/code-quality-improvements.md` and `lat.md/navigation.md` as part of the
current implementation map. Those files are not present in this checkout's
`lat.md/` directory; `tool-catalog.md`, `tool-plumbing.md` and `tools.md` are.
The absence was treated as the post-remediation doc set, not as a source defect.

## Scope

Agentic farming operations only. Hired labour is treated as a capacity input.
No source, test, catalog, config or `lat.md/` file was modified.
