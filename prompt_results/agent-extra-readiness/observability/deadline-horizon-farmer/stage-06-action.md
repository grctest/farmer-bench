# Stage 6 — Action

**Claim under test:** can the agent take the enabling action before the deadline and settle it in state?

**Source-verified.** Named deadlines carry enabling tools validated through `validateRegisteredToolReference` (`src/farmbench/engine/observe-alerts.ts#namedDeadlines` lines 422–434): `schedule_delivery`, `get_contract_settlement`, `settle_option`, `close_position`, `get_upcoming_obligations`, `report_crop_loss`, `enroll_insurance`, `file_acreage_report`, `reinstate_certification`, `get_negotiation_status`. The hardcoded RMA entry in `observe-views.ts` line 2959 also names `report_crop_loss`. `lat.md/finance.md#Obligations, tax, and bankruptcy` line 59 says `get_upcoming_obligations` names loan, covenant, option, futures and contract deadlines with enabling tools.

Lease notice and renewal entries (observe-alerts.ts lines 574–589) are pushed with **no enabling tool**, so an agent told a lease notice is due is not told which tool acts on it — a smaller instance of the "advisory" seam.

**Runtime-probed.** `--seed 1` day 1: the RMA deadline carried `enablingTool: 'report_crop_loss'` (probe extracted kinds/days but not every tool field); no dispatcher action was invoked, so settlement is **source-verified only**.

**Verdict:** PARTIAL — most named deadlines are actionable; lease notice/renewal and some payment deadlines lack an explicit tool. Finding F3.
