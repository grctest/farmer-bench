# 05 — Treatment

**Intent.** `lat.md/tool-catalog.md#Field and animals:17` says `scout_wildlife`, `install_wildlife_control` and `get_wildlife_status` expose vertebrate crop protection; `lat.md/precision-agronomy.md#Vertebrate pests:47` says installing a control charges the ledger and stores a capped record whose efficacy decays and expires.

**Exposure and reachability.** `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` registers all three tools with phases `M/A/E` (status `*`), and `probe-main.ts` found them in `TOOL_REGISTRY` (403–407 tools) and in the session's `availableTools`. No duplicate registrations were found for these names.

**Real mutation and settlement (observed).**

| Action | Probe result |
|---|---|
| `scout_wildlife` | `OK`, `costCents: 2500`, posts crop_protection/cash ledger lines, appends bounded observation (`WS-0-97-1`), creates the field wildlife seam |
| `install_wildlife_control deer_fence` | `OK`, `costCents: 208000` (40 acres × 5200¢), posts ledger, stores `WC-0-97-1`, efficacy 0.78 |
| NAV/ledger | `explore.ts`: `navCents 26583500 → 26375500` = exactly −208000; `probe-main.ts`: cash falls by the charge |
| `get_wildlife_status` | returns noisy `lastObservation`, `observedPressure`, and controls with `controlEfficacy` |
| Alerts | `wildlifeAlerts` emits on observed pressure ≥ 0.3, high/complaint at ≥ 0.55 (`wildlife.ts:454-499`); `observe.ts:940` folds them into `buildObservation` |

`installWildlifeControl` filters expired controls, caps at `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4`, refuses `INSUFFICIENT_FUNDS`, and recomputes `finance.cashCents` from the ledger — so this is settlement, not a notice. The `crop_damage` complaint advertised by the high-pressure alert is a real kind in `community.ts#COMMUNITY_COMPLAINT_KINDS:58`, so that seam is reachable too.

**Verdict.** Works for exposure, reachability, mutation, ledger charge and control lifecycle. **The treatment is economically self-defeating:** because `wildlifeFieldFactor` applies damage only when a control exists, buying the $2,080 fence is the act that creates loss (stage 8 / F1), and no threshold checks the purchase (stage 4 / F3).

**Fix.** Repair the damage model (F1) and add the threshold decision (F3); keep the ledger and cap logic unchanged.
