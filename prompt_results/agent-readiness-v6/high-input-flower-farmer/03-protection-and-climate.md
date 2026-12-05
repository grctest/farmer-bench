# 94 Stage 3 — Protection and climate

| Gate | Evidence |
|---|---|
| Exposed | `build_protected_structure` (`crop-animal-expansion.ts:198`), `get_protected_structure_status` (`:229`), `manage_greenhouse` enable/climate/service/status (`greenhouse.ts:58-109`). |
| Reachable | `buildProtectedStructure` refuses occupied/energy/fish-pond fields, `INSUFFICIENT_FUNDS` (`protected-cultivation.ts:221-233`). `enableGreenhouseClimate` requires a structure (`greenhouse-climate.ts:113-115` → `PREREQUISITE`). |
| Executed | Build posts equipment debit once, appends NAV-bearing `structures[]` resale = cost (`protected-cultivation.ts:241-290`). `setGreenhouseClimate` validates mode vent/heat/closed, 2–40 °C, 30–95 %RH, faulted mode → `CONTROLLER_FAULT` (`greenhouse-climate.ts:164-209`). |
| Effective | `protectedYieldFactor` (≤1.35×) caller `agronomy.ts:1716`; `frostBufferC` callers `agronomy.ts:1798`, `water-operations.ts:736`. Greenhouse disease factor reaches settlement via `greenhouseSettlementDiseaseFactor` (`greenhouse-climate.ts:262-286`). |
| Night | `advanceProtectedNight` caller `automation.ts:803` (dedup guard `:794-802`); `advanceGreenhouseNight` caller `labor-system.ts:841` — humidity drift, fault roll, service recovery (`serviceGreenhouseClimate`). **Defect HI-B:** both energy paths silently return unchanged state when cash < nightly cost (`protected-cultivation.ts:301`; `greenhouse-climate.ts:314`) — no notice, fault or benefit loss. |
| Observable | Status exposes fault + `nextTool=manage_greenhouse action=service` (`greenhouse.ts:214-219`). HI-B path exposes nothing. |
| Settled | Capital once; nightly utilities debits via `postLedgerEntry`. Structures inside NAV `structures` bucket (`scoring.ts:74`). |

**Stage verdict: Partial** — loop live; HI-B (Medium) breaks the paid-input/effect correspondence when cash-starved.
