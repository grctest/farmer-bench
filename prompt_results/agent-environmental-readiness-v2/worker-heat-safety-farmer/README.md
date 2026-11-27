# Worker heat safety farmer — audit index

**Verdict: PARTIAL — core hazard math is live, but the orientation readout and incident settlement are broken.**

We audit one narrow lens through the public tool surface of a fixed-seed (`--seed 1`) 365-day run: live temperature, fatigue, PPE and certifications must reach real injury rates, incident records and cash rather than advisory readouts. Persona: an AI agent running a hot-season farm for profit. **Method: source-verified only.** No runtime probe was run (`bun` is not available in the shell); every claim below is traced to a live caller chain in current `src/`, not to prior audit folders.

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Tools exposed; heat readout dead |
| 2 Heat response | [02-heat-response.md](02-heat-response.md) | Live in Night roll |
| 3 Strain / mitigation | [03-strain-and-mitigation.md](03-strain-and-mitigation.md) | Live but negligible magnitude |
| 4 Assignment gate | [04-assignment-gate.md](04-assignment-gate.md) | Spray/CDL gates real; equipment gate unwired |
| 5 Outcome | [05-outcome.md](05-outcome.md) | No booked incident loss; not observable |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 2 High, 2 Medium, 1 Low |

**Design anchors read:** `README.md`, `lat.md/environmental-systems.md#Worker safety`, `lat.md/weather.md#Daily weather`/`#Work windows`, `lat.md/compliance-trade.md#Employment compliance and PPE`, `lat.md/community-welfare.md#Owner work capacity`, `lat.md/tool-catalog.md#Machinery and labor` (all non-test docs). **Scope:** home life and succession excluded.

**Headline:** `heatInjuryFactor` / `ergonomicInjuryRate` / `safetyIncidentRate` are genuinely consumed by `labor-system.ts#rollInjury`, and certification is a real 0.5 rate discount (`safety.ts#certifiedRateMultiplier`). But `get_safety_status` computes its heat factor from a `state.weather.tMaxC` field that does not exist on `FarmState`, and `recordSafetyIncident` posts a notice only — no cash. An agent cannot see live heat in its safety status and cannot book an incident loss through the safety tool.
