# Verification — Generator auto-transfer (`generator_auto_transfer`)

## Method

Direct reads of current `src/` and non-test `lat.md/`. No `bun test`, full check chain, live provider, or dispatcher probe (none authorized). Source findings formed before consulting prior reports.

## Evidence classification

| Class | Used for |
| --- | --- |
| source-verified | All 12 stage gates, all 3 current findings, all resolved items |
| committed-artifact | `CHANGELOG.md` remediation entries |
| runtime-probed | None — runtime **not re-probed** |
| historical | Prior claims that no longer reproduce (resolved section only) |

## Cross-checks performed

- Profile (148–160): 2,800,000¢, 160,000¢, 20 kW/200 L, 0 kW load, 0 h saved, 0.1 h still required, min 0 acres, `security` — profile-derived.
- `buyAutomationAsset` generator-only `installGenerator` call (212–218) and `installGenerator` fields (322–366) confirmed.
- `NO_OP_EFFECT_CODES` contains `AUTOMATION_GENERATOR_READY` (59) and `executeAutomationAsset` wear condition (134–140) confirmed → G-F1.
- `generatorUsable` switch-condition check (135–140) confirmed.
- 0.05 L/kW-night burn (81, 203–225) and 2-night reserve alert (91, 605–628) confirmed.
- Generated schema + JSON row parsed → A-F1; `sell_automation` grep absent → A-F3.

## Gate summary

Exposed/Reachable/Executed/Effective/Observable/Settled: Pass (effect honestly notice-only). Condition/service gate: Fail (G-F1). Repeatable/economical: Technical partial; economics not verifiable.

## Bottom line

Technical support: **partial** (G-F1 Medium plus two Low gaps). Economic viability: **not verifiable**. Overall verdict: **Partially functional**.
