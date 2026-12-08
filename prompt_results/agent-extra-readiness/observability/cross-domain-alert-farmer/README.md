# The cross-domain-alert farmer

Audit of the narrow slice: **the alert fan-in preserves severity order, uniqueness and late-activating seams.**

- Prompt: `prompts/extra-prompts/observability/06-cross-domain-alert-farmer.md`
- Fixed setup: seed 42 (probe would use `--seed 1`), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`/check chain/`lat` CLI run). Evidence is source-verified.

## Overall verdict

**Partially functional.** Original verdict -> enhanced verdict: Partially functional -> Partially functional (unchanged). Severity ordering across the fan-in is correct and there is no post-merge cap or arrival-order truncation at the observation layer; late-activating domains are always included. Uniqueness, however, is enforced only in the prompt projection, not in `Observation.alerts`, and per-feed caps can drop distinct alerts before the merge.

Enhancement pass: confirmed 4, corrected 0, invalidated 0, new 0. All four Low findings re-verified against current source; no verdict change. Runtime not re-probed.

## Technical vs economic result

- **Technical:** fan-in is live and severity-ordered; duplicate-id collapsing and some per-feed caps are weaker than the prompt's guarantee.
- **Economic:** out of scope for this lens; not re-probed.

## Document index

| File | Stage (prompt §3) |
|---|---|
| [stage-01-tool-exposure.md](./stage-01-tool-exposure.md) | 1 Tool exposure |
| [stage-02-alert-sources.md](./stage-02-alert-sources.md) | 2 Alert sources |
| [stage-03-fan-in.md](./stage-03-fan-in.md) | 3 Fan-in |
| [stage-04-severity-order.md](./stage-04-severity-order.md) | 4 Severity order |
| [stage-05-uniqueness.md](./stage-05-uniqueness.md) | 5 Uniqueness |
| [stage-06-late-activating.md](./stage-06-late-activating.md) | 6 Late-activating seams |
| [stage-07-action.md](./stage-07-action.md) | 7 Action |
| [stage-08-evidence-settlement.md](./stage-08-evidence-settlement.md) | 8 Evidence and settlement |
| [findings-and-fixes.md](./findings-and-fixes.md) | Severity-ranked findings |
| [verification.md](./verification.md) | Evidence, queries, limits |

## Design sources

- `lat.md/tools.md#Observations` (lines 25-31): alerts are merged into one observation; notice volume is capped.
- `lat.md/engine-support.md#Zones and spatial readers` (lines 67-73): `zoneBriefingAlerts` flattens cause chains; `shouldWakeEarlyForAlerts`/`quietDayHint`.
