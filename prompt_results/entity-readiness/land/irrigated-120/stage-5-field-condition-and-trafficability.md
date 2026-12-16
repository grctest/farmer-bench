# Stage 5 — Field condition and trafficability (`irrigated_120`)

Verdict: **Fully functional** [source-verified].

- Trafficability at 0.85 available water; water stress; flux update; erosion/runoff; frost/hail microclimate; `majorFloodTrafficabilityDays` is the flood-day authority; published by `get_field_status`.
- Trace: `soil.ts`, `calibrated-weather.ts#majorFloodTrafficabilityDays`, `observability.ts#get_field_status`.
