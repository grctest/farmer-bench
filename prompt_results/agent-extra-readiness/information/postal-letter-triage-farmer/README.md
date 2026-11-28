# Postal-letter-triage farmer — audit index

Re-run of `prompts/extra-prompts/information/07-postal-letter-triage-farmer.md` against current `src/` and `lat.md` (no `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` read). Lens: required actions in letters actually dispatch tools and carry real, connected value.

**Verdict: PARTIAL.** `manage_mail` is registered and two of five templates dispatch real engine mutations (`test_forage`, `consult_union_rep`). Three residual gaps remain: two templates silently report `dispatched: true` with zero state mutation, the posted lab value is disconnected from the number that prices the lot, and union routing bypasses the registered tool envelope. The argument-schema finding from the earlier audit is **now fixed**.

**Finding count: 4** (1 HIGH, 2 MEDIUM, 1 LOW).

## Evidence legend

- **[source-verified]** — direct read of the cited file/symbol with its live-caller chain; no behaviour inferred from prose.
- **[committed-artifact]** — a committed file such as `docs/reference/scripted-year-baseline.json`; not regenerated this run.
- **[runtime-probed]** — none. `bun` is not installed in this shell (only `node` is present) and the prompt forbids a live model provider without operator authorization, so no `--seed 1` dispatcher probe was executed. Every finding uses the permitted `file/symbol + live-caller chain` form.

## Stage documents (one per section 3 stage)

1. [01-orientation.md](01-orientation.md) — observation/info reads, letter alerts, enabling tools.
2. [02-templates.md](02-templates.md) — `LETTER_TEMPLATES`, required actions, state grounding.
3. [03-tool-exposure.md](03-tool-exposure.md) — registration, schema, callability under `--seed 1`.
4. [04-routing.md](04-routing.md) — real dispatch vs intent-only notice.
5. [05-lab-report.md](05-lab-report.md) — posted RFV vs the tested value that settles.
6. [06-decision-effect.md](06-decision-effect.md) — work-order / decision effect of a routed action.
7. [07-settlement.md](07-settlement.md) — ledger landing of letter-driven cost/benefit.
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — fixed-seed observability of the loop.
9. [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and now-fixed items.

## Design docs consulted

`README.md`; `lat.md/architecture.md`; `lat.md/information-programs.md` (especially `Physical letters and light triage`, `Professional consultations`); `lat.md/tools.md`; `lat.md/tool-catalog.md`; `lat.md/tool-domains.md`; `lat.md/providers.md`; `lat.md/public-api.md`; `lat.md/cli-and-operations.md`; `lat.md/design-decisions.md`; `lat.md/validity.md`; `lat.md/weather.md`; `lat.md/precision-agronomy.md`; `lat.md/marketing-channels.md`; `lat.md/community-welfare.md`.
