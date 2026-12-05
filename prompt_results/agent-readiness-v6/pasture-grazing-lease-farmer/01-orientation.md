# Stage 1 — Orientation (81)

| Dimension | Evidence (source-verified) |
|---|---|
| Tool/schema | `get_herd_status` (`foundation.ts:135`), `get_field_status` (`observability.ts:458`), `manage_pasture` (`field-work.ts:1405-1566`), `check_rotation` (`housing.ts:813-823`), `get_lease_status` (`leases.ts:1679`) |
| Registration | all in `TOOL_REGISTRY` (`registry.ts:162,175` housing/leases spreads); livestock mutation tools gated by `hasDomain(state,'livestock')` (`registry.ts:732-763`) |
| Handler | `manage_pasture action=status` returns pastureAcres/forageKgHa/forageKg (`field-work.ts:1423-1435`); observation projects paddock parasite/rest readouts (`observe-views.ts:662-688,736-750`) and grazing reserve when any field has pastureAcres (`:771-773`) |
| Mutation | none on reads |
| Night caller | n/a |
| State | fields`pastureAcres/forageKgHa`, paddocks, herds, leases |
| Observation | standing forage/density inputs visible; **restDaysRequired=21 shown, but nothing tells the agent fresh paddocks sit at 0 with no nightly increment** (stage 3) |
| Ledger/NAV | none |
| File:symbol | `tools/registry/field-work.ts#manage_pasture`; `engine/observe-views.ts#paddockCleanReadout` |
| Verdict | Pass with friction: forage demand vs supply is computable from status tools, but paddock rest state is a dead-end readout (no enabling path disclosed). `check_rotation` itself accepts caller `tMinC` (default 10) — see stage 3. |
