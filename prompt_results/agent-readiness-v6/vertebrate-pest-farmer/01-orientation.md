# 62.1 Orientation
| tool/schema | registration | handler | mutation | Night caller | state | observation | ledger/NAV | file:symbol | evidence | gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_wildlife_status` `*` readOnly, `get_field_status`, `get_observation` | wildlife.ts:148-236 order91.3; observe entries | status handler reads fresh obs | read-only | n/a | `field.wildlife` | observedPressure (null if stale), ageDays, stale flag, controls+efficacy, recommendations when fresh+unprotected | none | `wildlife.ts#observedWildlifePressureStatus:566`, `#freshWildlifeObservation:526` | source-verified | Partial |

Stale handling verified: status pressure null when no fresh (≤30d) observation; age reported. Hidden pressure itself is **never** published (by design, wildlifeObservation adds noise) — but hidden pressure drives damage once seam exists (see 02), and no read discloses that hidden value or the seam's damage factor. `get_field_status`/`buildObservation` publish wildlife catalogue (observe.ts:591-602) but per-field hidden damage factor is not shown.
Defect: recommendations suppressed whenever any control record exists (`installed.length===0`, wildlife.ts:180) even if all expired (efficacy 0) — agent sees expired controls and no reinstall recommendation; alert enablingTool also wrong in that case (06). Fix in findings N62-3.
Verdict: **Partial** — noisy/stale honest; hidden driver + expired-control blindness.
