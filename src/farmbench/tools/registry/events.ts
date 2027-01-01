/** Defines agent tools for inspecting active events and their effects. */
import {
  CALIBRATED_EXTREMES,
  catalogEventIdForExtreme,
  DEFAULT_ENABLED_EXTREME_PACK,
  extremeAnnualProbability,
  extremeEnabled,
  extremeSeverityMidpoint,
  extremeTriggerBasis,
  resolveCalibratedExtremeId,
} from '../../engine/calibrated-weather.ts';
import {
  activeHazardCount,
  armCatalogEvent,
  armDisasterCampaign,
  compoundEventFactor,
  DERECHO_LIVE_WIND_BAND_MPH,
  DISASTER_CAMPAIGN_ARMING_COST_CENTS,
  floodLiveBandForState,
  HEAT_DOME_MIN_DURATION_TICKS,
  HEAT_DOME_REQUIRED_HOT_DAYS,
  HEAT_DOME_TRIGGER_TEMP_C,
  heatDomeArmedForYear,
  heatDomeLiveBand,
  hotDayStreak,
  isEventActive,
} from '../../engine/events.ts';
import {
  eventMagnitude,
  eventStage,
  summarizeEventBreadth,
} from '../../engine/events-breadth.ts';
import {
  chainSeasonStage,
  LIFECYCLE_CHAINS,
} from '../../engine/lifecycle-chains.ts';
import {
  activeCompoundDisasters,
  COMPOUND_DISASTER_CAMPAIGNS,
  compoundDisasterSchedule,
  heatDomeSpellWindow,
} from '../../engine/weather.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems#Community, events, and diversification]]
/** Shared events tool entries constant used across events calculations. */
export const eventsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 5,
    tool: {
      name: 'get_events',
      domain: 'events',
      action: 'get_events',
      phase: '*',
      description:
        'Return revealed event records as `{ events, count }`. Use action=summary for staged, magnitudes and affected systems; action=chains for lifecycle-chain status; default returns the raw event list.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: {
            type: 'string',
            enum: ['list', 'summary', 'stages', 'chains', 'chain_status'],
          },
          view: {
            type: 'string',
            enum: ['list', 'summary', 'stages', 'chains', 'chain_status'],
          },
          eventId: { type: 'string' },
          from_day: { type: 'integer' },
          to_day: { type: 'integer' },
          days: { type: 'integer' },
          limit: { type: 'integer', minimum: 1, maximum: 25 },
          cursor: { type: 'integer', minimum: 0 },
          mode: { type: 'string' },
          year_index: { type: 'integer' },
          zone_id: { type: 'string' },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const action =
          stringArg(input, 'action') || stringArg(input, 'view') || 'list';
        if (action === 'summary' || action === 'stages') {
          const summaries = summarizeEventBreadth(
            state.events,
            state.clock.ticks,
          );
          return {
            state,
            code: 'OK',
            data: {
              events: summaries,
              count: summaries.length,
              active: summaries.filter(
                (row) => row.stage === 'onset' || row.stage === 'active',
              ).length,
            },
          };
        }
        if (action === 'chains' || action === 'chain_status') {
          return {
            state,
            code: 'OK',
            data: {
              chains: LIFECYCLE_CHAINS.map((chain) => ({
                ...chain,
                seasonStage: chainSeasonStage(chain, state.clock.day),
              })),
            },
          };
        }
        const events = state.events.map((event) => ({
          ...event,
          stage: eventStage(event, state.clock.ticks),
          magnitude: eventMagnitude(
            event.eventId,
            event.severity,
            event.rawSeverity,
          ),
        }));
        return {
          state,
          code: 'OK',
          data: {
            events,
            count: events.length,
          },
        };
      },
    },
  },
  {
    order: 5.05,
    tool: {
      name: 'get_extreme_outlook',
      domain: 'events',
      action: 'get_extreme_outlook',
      phase: '*',
      readOnly: true,
      description:
        'Return the calibrated extreme trigger, return interval, enabled pack status and live band for any calibrated extreme id or catalog event alias (heat_dome, major_flood/flood, derecho, severe_drought/drought, severe_hail/hail, late_spring_frost/frost, early_autumn_freeze, blizzard). Pass includeDeclaredTrigger for the declared trigger and live band. Read-only.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          eventId: { type: 'string' },
          includeDeclaredTrigger: { type: 'boolean' },
          include_declared_trigger: { type: 'boolean' },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const requestedId = stringArg(input, 'eventId') || 'heat_dome';
        const eventId = resolveCalibratedExtremeId(requestedId);
        if (eventId === undefined) {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: {
              eventId: requestedId,
              validIds: CALIBRATED_EXTREMES.map((extreme) => extreme.id),
              enablingTool: 'get_extreme_outlook',
            },
          };
        }
        const includeDeclaredTrigger =
          input['includeDeclaredTrigger'] === true ||
          input['include_declared_trigger'] === true;
        const declaredBasis = includeDeclaredTrigger
          ? extremeTriggerBasis(eventId)
          : undefined;
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const enabledPack =
          state.climate?.enabledExtremePack ??
          state.runConfig?.enabledExtremePack ??
          DEFAULT_ENABLED_EXTREME_PACK;
        const catalogEvents = context?.catalog?.events.events ?? [];
        const catalogEventId = catalogEvents.some(
          (event) => event.id === requestedId,
        )
          ? requestedId
          : (catalogEventIdForExtreme(eventId) ?? eventId);
        const catalogEvent = catalogEvents.find(
          (event) => event.id === catalogEventId,
        );
        const heatDome = eventId === 'heat_dome';
        const matchingEvent = state.events.find(
          (event) =>
            event.eventId === catalogEventId ||
            event.eventId === requestedId ||
            event.eventId === eventId,
        );
        const triggered =
          isEventActive(state.events, catalogEventId, state.clock.ticks) ||
          isEventActive(state.events, eventId, state.clock.ticks);
        return {
          state,
          code: 'OK',
          data: {
            eventId,
            catalogEventId,
            enabled: extremeEnabled(eventId, enabledPack),
            annualProbability:
              catalogEvent?.annual_probability ??
              extremeAnnualProbability(eventId),
            triggered,
            enablingTool: 'get_events',
            ...(eventId === 'severe_drought'
              ? {
                  severityBand: {
                    yieldLossMidpoint: extremeSeverityMidpoint(
                      'severe_drought',
                      'yieldLoss',
                    ),
                  },
                }
              : {}),
            ...(heatDome
              ? {
                  armedThisYear: heatDomeArmedForYear(
                    seed,
                    state.clock.yearIndex,
                    enabledPack,
                  ),
                  triggerTempC: HEAT_DOME_TRIGGER_TEMP_C,
                  requiredHotDays: HEAT_DOME_REQUIRED_HOT_DAYS,
                  minDurationTicks: HEAT_DOME_MIN_DURATION_TICKS,
                  hotDayStreak: hotDayStreak(
                    seed,
                    state.climate,
                    state.clock.yearIndex,
                    state.clock.day,
                  ),
                  spellWindow:
                    heatDomeSpellWindow(
                      seed,
                      state.clock.yearIndex,
                      enabledPack,
                    ) ?? null,
                  pollinationLossPerDayPct: extremeSeverityMidpoint(
                    'heat_dome',
                    'cornPollinationLossPerDay',
                  ),
                  ...(matchingEvent?.impactBandMidpoint === undefined
                    ? {}
                    : {
                        impactBandMidpoint: matchingEvent.impactBandMidpoint,
                      }),
                  ...(matchingEvent?.tMaxUpliftC === undefined
                    ? {}
                    : { tMaxUpliftC: matchingEvent.tMaxUpliftC }),
                }
              : {}),
            ...(declaredBasis === undefined
              ? {}
              : {
                  declaredTrigger: declaredBasis.declaredTrigger,
                  triggerBasis: declaredBasis,
                  aspirational: declaredBasis.aspirational,
                  liveBand:
                    declaredBasis.liveTriggerKind === 'wind-band'
                      ? {
                          kind: 'wind-band',
                          thresholdMph: DERECHO_LIVE_WIND_BAND_MPH,
                        }
                      : declaredBasis.liveTriggerKind === 'hot-day-streak'
                        ? heatDomeLiveBand()
                        : declaredBasis.liveTriggerKind === 'inundation-band'
                          ? {
                              kind: 'inundation-band',
                              ...floodLiveBandForState({
                                state,
                                seed,
                                climate: state.climate,
                                yearIndex: state.clock.yearIndex,
                                day: state.clock.day,
                              }),
                            }
                          : { kind: 'unmodelled' },
                }),
          },
        };
      },
    },
  },
  {
    order: 5.06,
    tool: {
      name: 'get_disaster_campaign',
      domain: 'events',
      action: 'get_disaster_campaign',
      phase: '*',
      readOnly: true,
      description:
        'Return the active compound-disaster campaign schedule, currently active stages and the overlap loss factor. Pass campaignId (and optional startDay) to preview a shipped campaign schedule without arming. Read-only.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          campaignId: { type: 'string' },
          startDay: { type: 'integer', minimum: 1, maximum: 365 },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const requestedCampaignId = stringArg(input, 'campaignId');
        const requestedStartRaw = input['startDay'];
        const requestedStartDay =
          typeof requestedStartRaw === 'number' &&
          Number.isSafeInteger(requestedStartRaw) &&
          requestedStartRaw >= 1 &&
          requestedStartRaw <= 365
            ? requestedStartRaw
            : undefined;
        if (
          requestedCampaignId.length > 0 &&
          COMPOUND_DISASTER_CAMPAIGNS[requestedCampaignId] === undefined
        ) {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: { campaignId: requestedCampaignId },
          };
        }
        const previewStartDay =
          requestedStartDay ?? Math.max(1, state.clock.day);
        const preview =
          requestedCampaignId.length === 0
            ? undefined
            : {
                campaignId: requestedCampaignId,
                startDay: previewStartDay,
                schedule: compoundDisasterSchedule(
                  requestedCampaignId,
                  previewStartDay,
                ),
                retainerCents: DISASTER_CAMPAIGN_ARMING_COST_CENTS,
                enablingTool: 'arm_disaster_campaign',
              };
        const campaign = state.runConfig?.activeDisasterCampaign;
        if (campaign === undefined) {
          return {
            state,
            code: 'OK',
            data: {
              active: false,
              availableCampaigns: Object.keys(COMPOUND_DISASTER_CAMPAIGNS),
              retainerCents: DISASTER_CAMPAIGN_ARMING_COST_CENTS,
              enablingTool: 'arm_disaster_campaign',
              ...(preview === undefined ? {} : { preview }),
            },
          };
        }
        const schedule = compoundDisasterSchedule(
          campaign.campaignId,
          campaign.startDay,
        );
        const active = activeCompoundDisasters(
          campaign.campaignId,
          campaign.startDay,
          state.clock.day,
        );
        const hazards = activeHazardCount(state, active, campaign.campaignId);
        const lastStep = schedule[schedule.length - 1];
        const finished =
          lastStep !== undefined && state.clock.day > lastStep.endDay;
        return {
          state,
          code: 'OK',
          data: {
            active: !finished,
            finished,
            campaignId: campaign.campaignId,
            startDay: campaign.startDay,
            schedule,
            activeStages: active,
            activeHazardCount: hazards,
            compoundFactor: compoundEventFactor(hazards),
            retainerCents: DISASTER_CAMPAIGN_ARMING_COST_CENTS,
            enablingTool: finished
              ? 'arm_disaster_campaign'
              : 'respond_to_incident',
            ...(preview === undefined ? {} : { preview }),
          },
        };
      },
    },
  },
  {
    order: 5.07,
    tool: {
      name: 'arm_disaster_campaign',
      domain: 'events',
      action: 'arm_disaster_campaign',
      phase: 'M/A/E',
      description:
        'Arm a shipped compound-disaster campaign for a future start day, charging the published engine retainer through the ledger. Pass eventId instead of campaignId to stage one catalog event on a future day (1-365), including low-rate or otherwise unreachable hazards. Only one campaign may be active.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['startDay'],
        properties: {
          campaignId: { type: 'string' },
          eventId: { type: 'string' },
          startDay: { type: 'integer', minimum: 1, maximum: 365 },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const campaignId = stringArg(input, 'campaignId');
        const eventId = stringArgAny(input, 'eventId', 'event_id');
        const startDay = input['startDay'];
        if (
          typeof startDay !== 'number' ||
          !Number.isSafeInteger(startDay) ||
          startDay < 1 ||
          startDay > 365
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { campaignId, eventId, startDay, field: 'startDay' },
          };
        }
        if (eventId.length > 0) {
          if (startDay <= state.clock.day) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { eventId, startDay, field: 'startDay' },
            };
          }
          const definition = context?.catalog?.events.events.find(
            (entry) => entry.id === eventId,
          );
          if (definition === undefined) {
            return { state, code: 'UNKNOWN_ID', data: { eventId, startDay } };
          }
          const armedId = `EV-${state.clock.yearIndex}-armed-${eventId}-${startDay}`;
          if (state.events.some((event) => event.id === armedId)) {
            return {
              state,
              code: 'ALREADY_ACTIVE',
              data: { eventId, startDay },
            };
          }
          const armed = armCatalogEvent(state, definition, startDay);
          const armedEvent = armed.events.find((event) => event.id === armedId);
          return {
            state: armed,
            code: 'OK',
            data: {
              eventId,
              startDay,
              severity: definition.severity,
              durationTicks:
                armedEvent === undefined
                  ? definition.duration_ticks
                  : armedEvent.expiresAtTick - armedEvent.startTick,
              enablingTool: 'get_events',
            },
          };
        }
        if (startDay < state.clock.day) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { campaignId, startDay, field: 'startDay' },
          };
        }
        // The tool promises a single active campaign. Refuse a second arm
        // while the persisted campaign is still running, before it charges
        // another retainer or overwrites the active record. An expired
        // campaign no longer blocks a new one.
        const existingCampaign = state.runConfig?.activeDisasterCampaign;
        if (
          existingCampaign !== undefined &&
          COMPOUND_DISASTER_CAMPAIGNS[existingCampaign.campaignId] !== undefined
        ) {
          const existingSchedule = compoundDisasterSchedule(
            existingCampaign.campaignId,
            existingCampaign.startDay,
          );
          const lastStep = existingSchedule[existingSchedule.length - 1];
          const stillRunning =
            lastStep !== undefined && state.clock.day <= lastStep.endDay;
          const sameRequest =
            existingCampaign.campaignId === campaignId &&
            existingCampaign.startDay === startDay;
          if (stillRunning && !sameRequest) {
            return {
              state,
              code: 'ALREADY_ACTIVE',
              data: {
                campaignId,
                startDay,
                activeCampaignId: existingCampaign.campaignId,
                activeStartDay: existingCampaign.startDay,
              },
            };
          }
        }
        const result = armDisasterCampaign(state, campaignId, startDay);
        if (!result.ok) {
          const code =
            result.code === 'UNKNOWN_DISASTER_CAMPAIGN'
              ? 'UNKNOWN_ID'
              : result.code === 'INVALID_CAMPAIGN_START_DAY' ||
                  result.code === 'CAMPAIGN_START_IN_PAST'
                ? 'VALIDATION_ERROR'
                : result.code === 'CAMPAIGN_ALREADY_ARMED'
                  ? 'ALREADY_ACTIVE'
                  : 'INSUFFICIENT_FUNDS';
          return {
            state,
            code,
            data: { campaignId, startDay, reason: result.code },
          };
        }
        return {
          state: result.state,
          code: 'OK',
          data: {
            campaignId,
            startDay,
            costCents: result.costCents,
            enablingTool: 'get_disaster_campaign',
          },
        };
      },
    },
  },
  {
    order: 5.1,
    tool: {
      name: 'get_events_summary',
      domain: 'events',
      action: 'summary',
      phase: '*',
      description:
        'Return objective event summaries with stage, magnitude and affected systems; never estimates causal impact.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          events: summarizeEventBreadth(state.events, state.clock.ticks),
          count: state.events.length,
        },
      }),
    },
  },
];
