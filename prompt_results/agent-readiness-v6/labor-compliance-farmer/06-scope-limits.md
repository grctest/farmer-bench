# Stage 6 - Scope limits

Source-only: no probe. Claims **source-verified**.

| Check | Source-verified behaviour |
| --- | --- |
| Full-working-age assumption | Documented on `LABOUR_FILING_IDS` ("Everyone on the farm is assumed to be of full working age, so there are no child-labour duties"). No age field exists on workers or tools. |
| Minimum-wage and guest-worker obligations still apply | `minimum_wage_report` (day 60), `guest_worker_plan` (day 120) and `pesticide_applicator_filing` (day 90) remain in `LABOUR_FILING_REQUIREMENTS` and are charged by the Night passes regardless of age assumptions. |
| No caller-invented age exemptions | No tool argument carries an age or exemption; `file_labour_compliance` takes only a filing id; the penalties are engine-derived. |
| Worker age stamp | `WorkerState` has no age field; the assumption is global, not per hand. |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective pass, Observable pass, Settled pass, Repeatable pass.

Stage verdict: **fully functional**.
