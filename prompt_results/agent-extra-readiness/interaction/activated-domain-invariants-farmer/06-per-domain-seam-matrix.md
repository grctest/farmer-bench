# Stage 6 — Per-domain seam matrix

**Status: 6/8 fully covered; bees and aquaculture partial.** *Evidence: source-verified.*

| Domain | Validator | Opportunity | Night/tick effect |
|---|---|---|---|
| farm | hub cross-cutting + soil checks | `crop` / many levers | agronomy TickSystem |
| livestock | `assertLivestockState` (hub) | `livestock_processing`, `bootstrap_herd` | livestock TickSystem |
| apiary | apiary checks in livestock/hub | apiary levers | apiary TickSystem |
| bees | **none named** (no `assertBeesState`) | via apiary levers | apiary TickSystem (not domain-attributed) |
| machinery | machinery state checks in hub | `bootstrap_machine` (loose gate) | machinery TickSystem |
| storage | value-added/storage validators | `value_added_*` | night storage passes |
| manure | `assertManureManagementPlanState`, `assertManureStorageState` | manure levers | manure night rules |
| aquaculture | inline in `assertExpansionState:194-228` | `pond` (loose gate) | aquaculture TickSystem |

No active domain is *completely* devoid of some effect, but `runNightAutomations` itself
is domain-blind (stage 5), so "standing night automation covers each active domain" is
not satisfied. Grep for `assertBeesState`/`assertAquacultureState` returns no named
symbols. *source-verified.*
