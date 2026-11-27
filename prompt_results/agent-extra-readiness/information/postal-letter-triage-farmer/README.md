# Postal-letter-triage farmer — audit index

Audited: `prompts/extra-prompts/information/07-postal-letter-triage-farmer.md`. Lens: required actions in letters actually dispatch tools and carry real, connected value.

**Verdict: PARTIAL / BROKEN.** The `manage_mail` seam exists and is registered, and two of five required actions (`test_forage`, `consult_union_rep`) dispatch real engine mutations. However the tool's generated argument schema cannot express `letterId`/`toolName`, two required actions silently report success without mutating anything, and the postal lab report's stated RFV is disconnected from the tested value that actually reaches inventory valuation. Triaging letters is therefore not reliably a live, observable, tool-dispatching loop.

## Evidence legend

- **[source-verified]** — read directly from the cited file/symbol with an explicit live-caller chain; no behaviour inferred from prose.
- **[runtime-probed]** — none. `bun` is not installed in this shell (`bun --version` fails; `package.json#scripts.check` is Bun-based), and the prompts forbid invoking a live model provider without operator authorization. No `--seed 1` dispatcher probe was executed; every finding below uses the permitted `file/symbol + live-caller chain` evidence form.

## Stage documents (one per section 3 stage)

1. [01-orientation.md](01-orientation.md) — buildObservation / info reads, letters alerts, enabling tools.
2. [02-templates.md](02-templates.md) — `LETTER_TEMPLATES` and state grounding.
3. [03-tool-exposure.md](03-tool-exposure.md) — registration, routing, callability under `--seed 1`.
4. [04-routing.md](04-routing.md) — `routeLetter` real dispatch vs intent notice.
5. [05-lab-report.md](05-lab-report.md) — submitted lab report vs tested value.
6. [06-decision-effect.md](06-decision-effect.md) — work-order / settlement effect of a routed action.
7. [07-settlement.md](07-settlement.md) — ledger landing of letter-driven costs/benefits.
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — fixed-seed observability of the loop.
9. [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes.

## Design docs consulted

`README.md`, `lat.md/architecture.md`, `lat.md/information-programs.md` (especially `Physical letters and light triage`), `lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/providers.md`, `lat.md/public-api.md`, `lat.md/cli-and-operations.md`, `lat.md/design-decisions.md`, `lat.md/validity.md`, `lat.md/weather.md`, `lat.md/precision-agronomy.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` files were read.
