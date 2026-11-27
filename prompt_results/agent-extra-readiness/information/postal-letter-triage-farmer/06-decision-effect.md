# Stage 6 — Decision effect

Does completing a letter's required action change a work order or settled outcome?

## What works

- `consult_union_rep` dispatch books a paid consultation (`requestConsultation` charges the specialist fee and sets a reply day); the resolved fresh reply drives `unionRepLabourBlock`, which is consumed by `manage_payroll` (`src/farmbench/tools/registry/labor-payroll.ts:51`). A wage-setting decision is therefore affected. **[source-verified]**
- `test_forage` dispatch creates a paid test record that, at its `resultDay`, revalues an inventory lot and changes the price used by sale paths (`src/farmbench/engine/forage.ts:560-589`). **[source-verified]**

## What is broken / missing

- `records_request` (`file_log_entry`) and `delivery_confirmation` (`schedule_delivery`) produce `dispatched: true` but no work order, no ledger posting and no state delta — see 04-routing.md. These are the only letter actions a regulator/buyer-driven agent would treat as operational obligations, and they dead-end. **[source-verified]**
- `routeLetter` never creates or modifies a work order itself; all decision effect depends on the injected dispatcher. With the default branch, "completing" a letter cannot change a work order. **[source-verified]**

## Fix

Wire `file_log_entry` to `src/farmbench/tools/registry/records.ts` (`recordsToolEntries`) and `schedule_delivery` to `src/farmbench/tools/registry/logistics.ts` (`logisticsToolEntries`) through the same dispatcher interface, and assert a state-hash change in a `--seed 1` scripted test.
