# Auto-trigger bound

**Docs:** `lat.md/community-welfare.md#Succession`, `lat.md/finance-night.md#Lifecycle and household`. **Source:** `engine/succession.ts#SUCCESSION_AUTO_TRIGGER_NIGHTS:26`, `engine/succession.ts#advanceSuccessionNight:117`, `engine/labor-system.ts:495`, `engine/automation.ts:31,384`. Evidence `S`.

## Intended behaviour

The auto-file window must file at most once after the documented 30-night injury window.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| At 30 nights with cash | Auto-files once as `family-successor`, illness plan, `DEFAULT_ESTATE_COST_CENTS` (`succession.ts:128-140`) `R` constant check | guarded |
| Repeated nights | Plan existence check makes further calls no-ops (`:121-126`) `S` | guarded |
| Live call site | `advanceSuccessionNight` is called from `automation.ts:384` inside the automation Night pass, not the finance lifecycle wrapper — **F-3 (Low, doc drift)** `S` | note |
| Skipped counter | Gate requires exact `injury.waitingDays !== 30` (`succession.ts:131`); `labor-system.ts:495` increments by one per unavailable night, so a restored/paused state above 30 never fires — **F-1 (Medium)** `S` | gap |

## Verdict

**HELD for once-only**, **PARTIAL for robustness**: one open Medium finding F-1 (exact equality) and one Low F-3 (call-site citation).
