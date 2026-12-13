# Stage 8 - Evidence and settlement

Prompt stage 8: does the fixed-seed probe show each active domain validated,
offered and automated at settlement, or is coverage cosmetic?

## What the source shows

"Cosmetic" would mean the domain is stored but nothing reacts. That is not the
case for validation: the hub runs the same fixed sequence every tick, and every
domain's state is checked (stage 3). It is also not the case for opportunities:
the lever list is recomputed from live state on every observation, prompt and
`get_profit_levers` call (`profit-opportunities.ts:1031-1048`; callers
`observe-views.ts:4679`, `prompt.ts:357`, `profit-levers.ts:31`). It *is*
partly the case for automation: `runNightAutomations` has no seam for apiary,
bees or aquaculture (AD-01).

## Probe design (not run in this batch)

Runtime probes are forbidden by the batch rules. The fixed-seed probe to run
later:

Setup: `--seed 1`, standard realism ruleset, 365 days.

1. `get_observation` - record `domains`, `capabilities`, `opportunities`.
2. Establish bees (`manage_bees establish`), build a fish pond
   (`build_fish_pond`), file an MMP (`file_report` mmp) once over the AU
   threshold.
3. Re-read `get_observation`, `get_profit_levers`, `get_mmp_status`,
   `get_enterprise_status`.
4. Buy an automation asset and set its rule (`buy_automation`,
   `set_automation`), then run one night tick (`end_phase` x3).
5. Read the `AUTOMATION_EXECUTED` notices and the automation status.

Expected assertions from source:

| Assertion | Expected today | Basis |
|---|---|---|
| `domains` grows with bees | `apiary`, `bees` added | `active-domains.ts:17` |
| `domains` grows with pond/MMP | `aquaculture` / `manure` added | `active-domains.ts:26-32` |
| capability rows for farm/bees | absent | `active-domains.ts:49-108` |
| apiary lever appears | `bees` available after colony | `profit-opportunities.ts:557-558` |
| manure lever | never | AD-04 |
| apiary/aquaculture automation | cannot be set | AD-01 |
| night automation for livestock/storage | executes when asset+power+rule | `automation.ts:512-560` |
| invariant failure on activation | none expected | unconditional hub |

## Settlement

Domain activation changes no settled money by itself; the automation and
opportunity effects do. A 365-day NAV comparison was not run. The audit's
settlement question is answered at the source level: validators settle for all
domains, opportunities settle for all but manure, automations settle for only
the asset-backed subset.

## Verdict

Coverage is real for validation and opportunities, partial for automation.
The pivot is not cosmetic, but the "every active domain is validated, offered
and automated" guarantee is false for apiary/bees (no automation), manure (no
opportunity) and farm/bees (no capability row).
