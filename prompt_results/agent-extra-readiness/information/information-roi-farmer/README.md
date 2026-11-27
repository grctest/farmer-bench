# Information-roi farmer — audit index

Audited: `prompts/extra-prompts/information/09-information-roi-farmer.md`. Lens: paid information changes a real decision and settlement outcome in a fixed-seed A/B.

**Verdict: PARTIAL / BROKEN.** `scouting` genuinely changes a spray gate and settled spray efficacy, and the real purchase tools mutate cash. But `buy_sensor` and `subscribe` cannot be invoked through their generated native schemas (`sensorId`/`subscriptionId` are absent from the closed argument tables), and `stripTrialEstimate` has no non-read consumer — trial results sit in `state` and never reach a practice or input decision. The suspected descriptive-only seam (`infoValueToolEntries`) is confirmed, but the real purchase path is partly blocked.

## Evidence legend

- **[source-verified]** — direct file/symbol read with an explicit live-caller chain.
- **[runtime-probed]** — none. `bun` is not installed; no live model provider authorized. No A/B `--seed 1` run was executed. All findings use the permitted `file/symbol + caller chain` form.

## Stage documents (one per section 3 stage)

1. [01-orientation.md](01-orientation.md)
2. [02-descriptive-vs-real.md](02-descriptive-vs-real.md)
3. [03-purchase-exposures.md](03-purchase-exposures.md)
4. [04-information-output.md](04-information-output.md)
5. [05-trial-output.md](05-trial-output.md)
6. [06-decision-chain.md](06-decision-chain.md)
7. [07-settlement-diff.md](07-settlement-diff.md)
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
9. [findings-and-fixes.md](findings-and-fixes.md)

## Design docs consulted

`README.md`, `lat.md/tool-catalog.md` (Info, compliance, and systems), `lat.md/precision-agronomy.md` (Strip trials, Scouting), `lat.md/information-programs.md` (Sensors and subscriptions, Advice and rumours), plus `lat.md/architecture.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/providers.md`, `lat.md/public-api.md`, `lat.md/design-decisions.md`, `lat.md/validity.md`, `lat.md/weather.md`, `lat.md/marketing-channels.md`, `lat.md/cli-and-operations.md`, `lat.md/community-welfare.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` files were read.
