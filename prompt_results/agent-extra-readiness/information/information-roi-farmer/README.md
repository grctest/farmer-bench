# Information-ROI farmer — audit index

Re-run of `prompts/extra-prompts/information/09-information-roi-farmer.md` against current `src/` and `lat.md` (no `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` read). Lens: paid information changes a real decision and settlement outcome in a fixed-seed A/B.

**Verdict: PARTIAL — no proven ROI.** The four real purchase tools are exposed, schema-expressible and debit cash, and scouting reaches a spray gate. But the strip-trial estimate never reaches a decision or settlement, the spray gate names the free tool rather than the payable one, and the descriptive view omits costs. The earlier `buy_sensor`/`subscribe` schema blocker is **now fixed**. No A/B was run this re-run, so no cash/NAV/lot delta is claimed.

**Finding count: 3** (1 HIGH, 1 MEDIUM, 1 LOW).

## Evidence legend

- **[source-verified]** — direct read of the cited file/symbol with its live-caller chain.
- **[committed-artifact]** — a committed file such as `docs/reference/scripted-year-baseline.json`; it is a scripted-driver baseline, not a paid-information A/B.
- **[runtime-probed]** — none. `bun` is unavailable (only `node` is present) and no live model provider is authorized; no `--seed 1` A/B was executed. Earlier probe artifacts in this folder were stale and have been removed rather than cited.

## Stage documents (one per section 3 stage)

1. [01-orientation.md](01-orientation.md) — purchasable info tools, costs, enabling actions.
2. [02-descriptive-vs-real.md](02-descriptive-vs-real.md) — `get_value_of_information` vs `infoEconomyToolEntries`.
3. [03-purchase-exposures.md](03-purchase-exposures.md) — `buy_sensor`, `subscribe`, `scout_field_visit`, `run_strip_trial`.
4. [04-information-output.md](04-information-output.md) — `scoutingObservation` reaching a decision.
5. [05-trial-output.md](05-trial-output.md) — `stripTrialEstimate` reaching a settled decision.
6. [06-decision-chain.md](06-decision-chain.md) — paid purchase changing a work order/rate/lot.
7. [07-settlement-diff.md](07-settlement-diff.md) — cash/NAV/lot delta and ROI.
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — fixed-seed A/B observability.
9. [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, fixes, now-fixed items.

## Design docs consulted

`README.md`; `lat.md/tool-catalog.md` (especially `Info, compliance, and systems`); `lat.md/precision-agronomy.md` (especially `Strip trials`); `lat.md/information-programs.md` (especially `Sensors and subscriptions`); `lat.md/tools.md`; `lat.md/tool-domains.md`; `lat.md/providers.md`; `lat.md/public-api.md`; `lat.md/cli-and-operations.md`; `lat.md/validity.md`; `lat.md/design-decisions.md`; `lat.md/architecture.md`; `lat.md/marketing-channels.md`; `lat.md/weather.md`; `lat.md/community-welfare.md`.
