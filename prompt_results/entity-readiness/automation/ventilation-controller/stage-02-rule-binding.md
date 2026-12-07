# Stage 2 - Rule setup and enabling tools

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Rule kind | `frost_heater` is in `AUTOMATION_RULE_KINDS` (`src/farmbench/engine/state/advanced-systems-state.ts`) | source-verified |
| Binding | `assetForRule` matches the ventilation controller's `ruleKind: 'frost_heater'` (`automation-assets.ts`) | source-verified |
| Enabling tool | unbound rule -> advisory with `buy_automation` (`automation.ts`) | source-verified |

## Findings

### VN-F02 - Rule semantics mismatch (Low)

The ventilation controller is enabled by a `frost_heater` rule. Nothing in the executed effect heats on frost or ventilates on heat; the rule is only a binding label. An agent reading the tool descriptions could reasonably expect a frost-heater effect from that rule.

- Fix: rename the rule kind to a neutral `climate_control` (or add a dedicated ventilation rule) and document that the asset, not the rule name, determines the effect.
- Positive regression: enabling the rule with a ventilation controller runs ventilation, not heating.
- Negative regression: with no controller the rule is advisory.
