# Information audit prompts

These prompts audit information honesty and value: advice truth leakage, rumour reliability, sensor noise, subscription timeliness, staleness, consultations, letters, forecast intervals and skill, information ROI and fidelity levels.

| Prompt | Audit lens |
|---|---|
| [01-honest-advice-reader-farmer.md](01-honest-advice-reader-farmer.md) | `get_advice` never reveals hidden truth, even indirectly. |
| [02-rumour-reliability-farmer.md](02-rumour-reliability-farmer.md) | Rumours carry a usable trust signal and event knowledge flags change decisions. |
| [03-owned-sensor-noise-farmer.md](03-owned-sensor-noise-farmer.md) | Buying a sensor actually tightens reading noise and is not scored as pure loss. |
| [04-subscription-timeliness-farmer.md](04-subscription-timeliness-farmer.md) | Subscriptions buy real fidelity and timeliness, not just better-looking metadata. |
| [05-information-staleness-farmer.md](05-information-staleness-farmer.md) | Stale advice, imagery and letters are flagged before expiry with an enabling tool. |
| [06-paid-consultation-farmer.md](06-paid-consultation-farmer.md) | Consultation fee, latency, confidence scope and per-specialist cap all hold. |
| [07-postal-letter-triage-farmer.md](07-postal-letter-triage-farmer.md) | Required actions in letters actually dispatch tools and carry connected value. |
| [08-forecast-skill-auditor-farmer.md](08-forecast-skill-auditor-farmer.md) | Forecast intervals and skill scoring cover everything the docs promise, including price forecasts. |
| [09-information-roi-farmer.md](09-information-roi-farmer.md) | Information spending changes at least one real decision and settlement outcome. |
| [10-observability-fidelity-farmer.md](10-observability-fidelity-farmer.md) | Fidelity levels edit only the prompt view, never canonical state or tool payloads. |

| [11-stance-freeze-farmer.md](11-stance-freeze-farmer.md) | A prompt-only stance label changes fairness evidence but never tool payloads or settlement. |
| [12-perturbation-roundtrip-farmer.md](12-perturbation-roundtrip-farmer.md) | Renamed tools and labels translate back to the same canonical state. |
| [13-registry-visibility-farmer.md](13-registry-visibility-farmer.md) | Phase and state gating hides unusable tools without leaving them advertised or undiscoverable. |
| [14-advisor-standing-farmer.md](14-advisor-standing-farmer.md) | Advisor standing bands are a live trust signal that changes weighting without leaking truth. |
| [15-soil-lab-latency-farmer.md](15-soil-lab-latency-farmer.md) | Soil tests deliver delayed, noisy value rather than instant ground truth. |
| [16-hidden-pressure-threshold-farmer.md](16-hidden-pressure-threshold-farmer.md) | Hidden pressure stays unpublished while noisy sightings and thresholds still drive treatments. |
| [17-agent-memory-archival-recall-farmer.md](17-agent-memory-archival-recall-farmer.md) | Overwritten memory is recoverable from the bounded archive; overflow and scratchpad clearing are observable. |

All results go to `prompt_results/agent-extra-readiness/information/<scenario>/`.
