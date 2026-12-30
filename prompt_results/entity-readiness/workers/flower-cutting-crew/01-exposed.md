# Gate: Exposed

**Verdict: Pass (exposed), with a reachability gap.**

Every crew-facing symbol the prompt names is registered once and exported:
`hire_worker` / `get_hire_market` / `manage_workforce` / `pay_payroll` /
`file_labour_compliance` / `buy_ppe` / `get_labour_compliance_status` /
`harvest_field` / `manage_harvest` / `get_flower_enterprise_budget`.

- `WORKER_SPECIALTIES.flower_cutter` is published.
- The `flower_cutter` specialty can be assigned by `manage_workforce`
  (`specialty`) and in one action by `manage_workforce` (`hire`).
- No placeholder/shadow registration was found for these names.

Gap (exposed but unusable): there is no `cut_flowers` work-order operation in
`WORK_ORDER_OPERATIONS`, so the specialty has nothing exposed to bind to. See
[stage-02-qualification-flower-cut.md](stage-02-qualification-flower-cut.md)
and FCC-01.

Evidence: source-verified.

