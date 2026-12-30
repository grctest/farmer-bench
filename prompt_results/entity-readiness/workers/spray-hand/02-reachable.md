# Gate: Reachable

**Status: Pass (source-verified) — with the spray-duty caveat SPRAY-04.**

- `labor` and `field_work` tools carry no prerequisite domain; `availableToolsForState` admits them.
- Opening state ships the `sprayer_pull_60ft` sprayer and a hire market (`get_hire_market`);
  `manage_workforce action=hire` enforces the 0.6 skill floor and rolls the hire back if it fails.
- Certifications are reachable through `manage_workforce action=certify`; activation requires
  `applicator_respirator` PPE (`buy_ppe`) and both spray certificates.
- `spray_duty` blocks its own assignee from binding spray orders (SPRAY-04).
- See [stage-01-identity.md](stage-01-identity.md), [stage-03-certification.md](stage-03-certification.md),
  [stage-07-safety.md](stage-07-safety.md).
