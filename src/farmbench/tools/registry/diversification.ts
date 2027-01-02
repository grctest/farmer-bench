/** Agent tools for agritourism, field-to-energy conversion and biogas. */

import {
  agritourismPhaseCapCents,
  SEASON_ANCILLARY_CAP_CENTS,
  seasonAncillaryRemainingCents,
} from '../../engine/ancillary-income.ts';
import { fishPondStatus } from '../../engine/animal-enterprises.ts';
import { diversifiedObservationBlock } from '../../engine/coop-system.ts';
import {
  AGRITOURISM_OFFERINGS,
  AGRITOURISM_STANDING_DELTA_SCOPE,
  applyDigestate,
  BIOGAS_REVENUE_IS_FLAT,
  buildDigester,
  convertFieldToEnergy,
  DIGESTATE_KG_PER_HEAD_PER_SEASON,
  DIGESTATE_PRODUCT_ID,
  DIGESTATE_RATE_KG_PER_ACRE,
  DIGESTER_ANNUAL_REVENUE_CENTS,
  DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON,
  DIGESTER_MIN_HEAD,
  DIVERSIFIED_DECOMMISSION_SHARE,
  DIVERSIFIED_RESALE_SHARE,
  digesterNavDeltaCents,
  digesterOneSeasonNavDeltaCents,
  diversifiedDecommissionLiabilityCents,
  ENERGY_CONTRACTED_FLOOR_SHARE,
  ENERGY_ECONOMICS,
  ENERGY_FINANCING_MODES,
  ENERGY_GRID_EXPORT_SHARE,
  ENERGY_METER_PROFILES,
  ENERGY_MIN_STAGE_ACRES,
  ENERGY_SETTLEMENT_DAYS,
  ENERGY_TECHNOLOGIES,
  ENERGY_WIND_REFERENCE_MS,
  energyCapacityFactor,
  energyConversionQuote,
  energyLeaseAnnualRevenueCentsPerAcre,
  energyNavDeltaCentsPerAcre,
  energyPaybackYears,
  energySeasonSolarMjTotal,
  energyShortfallLoadSheddingNote,
  energyWeatherSeedForState,
  hostAgritourism,
  isAgritourismOffering,
  isEnergyFinancing,
  isEnergyTechnology,
  MAX_AGRITOURISM_HEADS_PER_DAY,
  retireDiversifiedEnterprise,
  settleBiogasRevenue,
  settleEnergyContracts,
  windResourceMultiplier,
  windSeasonMeanMs,
} from '../../engine/diversified-enterprises.ts';
import {
  disposeFlowerLot,
  flowerDemandHeadroom,
  flowerEnterpriseBudget,
  flowerEnterpriseObservation,
  settleFloristDemand,
} from '../../engine/flower-enterprise.ts';
import { ledgerCostByEnterprise } from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import { buildCompostPile, herdManureKg } from '../../engine/manure-storage.ts';
import {
  creditStandalonePowerSurplus,
  powerExportQuoteCents,
  settlePowerExport,
  standalonePowerSurplusKwh,
} from '../../engine/power-system.ts';
import {
  AGRITOURISM_LIABILITY_CENTS_PER_HEAD,
  AGRITOURISM_NO_COVER_HEADS_PER_DAY,
} from '../../engine/programs.ts';
import { ownerHoursForState } from '../../engine/scheduler/capacity.ts';
import { cancelWorkOrder } from '../../engine/scheduler/work-orders.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { weatherForRunDay } from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

/**
 * State-derived weather for one settlement day. Purpose: observation and
 * settlement must read the same climate-regime-adjusted signal, never the raw
 * daily curve. Owner: diversification tool layer; Sync: uses the authoritative
 * run seed from `energyWeatherSeedForState` and never a caller-supplied seed.
 */
function regimeWeatherForDay(
  state: Parameters<typeof energyWeatherSeedForState>[0],
  day: number,
) {
  try {
    return weatherForRunDay({
      seed: energyWeatherSeedForState(state),
      climate: state.climate,
      yearIndex: state.clock.yearIndex,
      day,
    });
  } catch {
    return undefined;
  }
}

/**
 * Lien gate applied by both metered-export tools. Purpose: export cash is a
 * sale of pledged collateral and must obey the same release rule as every
 * other sale outlet. Owner: diversification tool layer. Sync: uses the lender
 * guard on the meter id and on each converted energy-site id.
 */
function powerExportLienBlock(
  state: Parameters<typeof powerExportQuoteCents>[0],
): Record<string, unknown> | null {
  const applications = state.programsState?.applications ?? [];
  // MEX-03: a legacy/manual pledge on the export meter id must block both
  // export tools before the per-site loop, matching the documented guarantee.
  const meterCheck = lienSaleGuard(applications, 'power_export');
  if (!meterCheck.allowed) {
    return {
      reason: meterCheck.reason ?? 'pledged collateral needs a lien release',
      enablingTool: meterCheck.enablingTool ?? 'pay_off_lien',
    };
  }
  const sites = state.extendedSystems?.diversified?.energySites ?? [];
  const blocked = sites
    .map((site) => lienSaleGuard(applications, site.id))
    .find((check) => !check.allowed);
  if (blocked === undefined) return null;
  return {
    reason: blocked.reason ?? 'pledged collateral needs a lien release',
    // The guard knows whether the lien still needs paying or only releasing.
    enablingTool: blocked.enablingTool ?? 'pay_off_lien',
  };
}

/**
 * MEX-04: site-scoped lien gate for annual contracted settlement. The engine
 * `settleEnergyContracts` is the authority; this mirrors its decision so the
 * agent is told which pledged site blocked the call before any cash moves.
 */
function energySettlementLienBlock(
  state: Parameters<typeof settleEnergyContracts>[0],
): Record<string, unknown> | null {
  const applications = state.programsState?.applications ?? [];
  const sites = (state.extendedSystems?.diversified?.energySites ?? []).filter(
    (site) => site.lastSettledYearIndex !== state.clock.yearIndex,
  );
  const blocked = sites
    .map((site) => ({ site, check: lienSaleGuard(applications, site.id) }))
    .find(({ check }) => !check.allowed);
  if (blocked === undefined) return null;
  return {
    siteId: blocked.site.id,
    reason: blocked.check.reason ?? 'pledged collateral needs a lien release',
    enablingTool: blocked.check.enablingTool ?? 'pay_off_lien',
  };
}

/**
 * F-PE-10: this farm can carry a metered export balance at all — it has a
 * power seam or at least one energy site that settles into the meter. Used as
 * the `available` gate of `sell_power_export` / `settle_power_export` so a farm
 * with no energy infrastructure is not offered a settlement that can only
 * refuse; the match is deliberately broad so a zeroed meter (already settled)
 * still reaches the specific refusal code instead of a generic phase gate.
 */
function exportMeterSurfaceAvailable(state: FarmState): boolean {
  return (
    state.extendedSystems?.power !== undefined ||
    (state.extendedSystems?.diversified?.energySites?.length ?? 0) > 0
  );
}

/** One metered-export settlement handler shared by the canonical name and its alias. */
function settlePowerExportTool(
  state: Parameters<typeof powerExportQuoteCents>[0],
  args: unknown,
  alias: boolean,
): ToolInvocationResult {
  const input = asRecord(args);
  const quote = powerExportQuoteCents(state);
  const ignoredArgs = ['priceCents', 'tariffCentsPerKwh', 'exportKwh'].filter(
    (key) => input[key] !== undefined,
  );
  const lienBlock = powerExportLienBlock(state);
  const marker = alias
    ? { aliasOf: 'sell_power_export' }
    : { canonicalTool: 'sell_power_export', aliasTool: 'settle_power_export' };
  const quoteData = {
    exportKwh: quote.exportableKwh,
    tariffCentsPerKwh: quote.tariffCentsPerKwh,
    creditCents: quote.creditCents,
  };
  if (lienBlock !== null) {
    return {
      state,
      code: 'SALE_REQUIRES_LIEN_RELEASE',
      data: { ...lienBlock, ...quoteData, ignoredArgs, ...marker },
    };
  }
  const result = settlePowerExport(state, state.clock);
  if (result.ok) {
    return {
      state: result.state,
      code: 'OK',
      data: { ...result.data, ...quoteData, ignoredArgs, ...marker },
    };
  }
  const code =
    alias && result.code === 'NO_POWER_EXPORT'
      ? 'NOTHING_TO_SETTLE'
      : result.code;
  return {
    state,
    code,
    data: { ...result.data, ...quoteData, ignoredArgs, ...marker },
  };
}

/**
 * Retires every livestock herd while settling the state bound to them: live
 * `herd_work` orders are cancelled, open herd-work sessions are closed,
 * automation rules keyed to a retired herd are removed, and active genetics
 * records are marked `culled`. Purpose: livestock retirement must leave no
 * orphaned work order, session, rule or breeding record behind (F15-02).
 * Owner: diversification tool layer. Sync: mirrors the apiary branch, which
 * settles apiary seams and contracts on retirement.
 */
function retireLivestockEnterprise(
  state: FarmState,
  retiredHerdIds: readonly string[],
): {
  readonly state: FarmState;
  readonly cancelledWorkOrderIds: readonly string[];
  readonly closedSessionIds: readonly string[];
  readonly removedAutomationRuleIds: readonly string[];
  readonly culledGeneticsRecordIds: readonly string[];
} {
  const retired = new Set(retiredHerdIds);
  const cancelledWorkOrderIds: string[] = [];
  const workOrders = state.workOrders.map((order) => {
    const herdId =
      order.effectData?.kind === 'herd_work'
        ? order.effectData.herdId
        : order.enterpriseId;
    if (
      herdId === undefined ||
      !retired.has(herdId) ||
      (order.operation !== 'herd_work' &&
        order.effectData?.kind !== 'herd_work') ||
      order.status === 'complete' ||
      order.status === 'cancelled' ||
      order.status === 'failed'
    ) {
      return order;
    }
    cancelledWorkOrderIds.push(order.id);
    return cancelWorkOrder(order, 'livestock_retired');
  });

  const herdWork = state.extendedSystems?.herdWork;
  const closedSessionIds: string[] = [];
  const sessions = (herdWork?.sessions ?? []).map((session) => {
    if (!retired.has(session.herdId) || session.complete) return session;
    closedSessionIds.push(session.id);
    return { ...session, complete: true };
  });

  const rules = state.automation?.rules ?? [];
  const removedAutomationRuleIds: string[] = [];
  const keptRules = rules.filter((rule) => {
    if (rule.herdId === undefined || !retired.has(rule.herdId)) return true;
    removedAutomationRuleIds.push(rule.id);
    return false;
  });

  const geneticsRecords = state.genetics?.records;
  const culledGeneticsRecordIds: string[] = [];
  const nextGeneticsRecords = geneticsRecords?.map((record) => {
    if (record.status !== 'active' || !retired.has(record.herdId)) {
      return record;
    }
    culledGeneticsRecordIds.push(record.id);
    return { ...record, status: 'culled' as const };
  });

  const changed =
    cancelledWorkOrderIds.length > 0 ||
    closedSessionIds.length > 0 ||
    removedAutomationRuleIds.length > 0 ||
    culledGeneticsRecordIds.length > 0;

  return {
    state: changed
      ? {
          ...state,
          livestock: [],
          workOrders,
          extendedSystems:
            herdWork === undefined || state.extendedSystems === undefined
              ? state.extendedSystems
              : {
                  ...state.extendedSystems,
                  herdWork: { ...herdWork, sessions },
                },
          ...(state.automation === undefined
            ? {}
            : { automation: { ...state.automation, rules: keptRules } }),
          ...(state.genetics === undefined || nextGeneticsRecords === undefined
            ? {}
            : {
                genetics: {
                  ...state.genetics,
                  records: nextGeneticsRecords,
                },
              }),
        }
      : { ...state, livestock: [] },
    cancelledWorkOrderIds,
    closedSessionIds,
    removedAutomationRuleIds,
    culledGeneticsRecordIds,
  };
}

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems#Community, events, and diversification]]
// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems]]
/** Diversified enterprise tool entries. */
export const diversificationToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 130,
    tool: {
      name: 'offer_agritourism',
      domain: 'markets',
      action: 'offer_agritourism',
      phase: 'M/A/E',
      description:
        'Host a seasonal agritourism offering (u_pick, farm_tours, school_visits, harvest_dinner). Posts engine-priced revenue and separate labour, bounded by season, daily headcount, the shared owner-hour budget and an agritourism phase cap. More than 20 daily heads needs an active non-crop liability policy covering 25,000c per head; optional neighbourId chooses which neighbour receives the standing delta. Supports dry_run for a non-mutating preflight.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          offeringId: { type: 'string' },
          offering_id: { type: 'string' },
          heads: { type: 'number' },
          neighbourId: { type: 'string' },
          neighbour_id: { type: 'string' },
          dry_run: { type: 'boolean' },
        },
        allOf: [
          {
            anyOf: [
              {
                properties: { offeringId: { type: 'string' } },
                required: ['offeringId'],
              },
              {
                properties: { offering_id: { type: 'string' } },
                required: ['offering_id'],
              },
            ],
          },
        ],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const offeringId = stringArgAny(input, 'offeringId', 'offering_id');
        if (!isAgritourismOffering(offeringId)) {
          return { state, code: 'UNKNOWN_PROGRAM', data: { offeringId } };
        }
        const neighbourId = stringArgAny(input, 'neighbourId', 'neighbour_id');
        const result = hostAgritourism(
          state,
          offeringId,
          numberArg(input, 'heads', 1),
          state.clock,
          neighbourId.length > 0 ? neighbourId : undefined,
        );
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: {
                revenueCents: result.revenueCents,
                ...(result.data ?? {}),
              },
            }
          : {
              state,
              code: result.code,
              data: { offeringId, ...(result.data ?? {}) },
            };
      },
    },
  },
  {
    order: 131,
    tool: {
      name: 'convert_field_to_energy',
      domain: 'markets',
      action: 'convert_field_to_energy',
      phase: 'M/A/E',
      description:
        'Convert an empty field to a solar or wind installation. The default own financing pays capital up front, stops cropping and books 10% decommission liability; financing=lease hosts a third-party installation with zero upfront capital and a metered per-kWh host lease. Annual revenue is settled separately.',
      // Hand-written because the generated closed argument schema has no
      // `technology` key, which makes a native tool call unable to name the
      // technology the handler requires.
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          technology: {
            type: 'string',
            enum: [...ENERGY_TECHNOLOGIES],
          },
          fieldId: { type: 'string' },
          field_id: { type: 'string' },
          acres: {
            type: 'number',
            description:
              'Ignored: a field conversion is whole-field (echoed in ignoredArgs). The response reports the converted acres and whole-field capital.',
          },
          financing: {
            type: 'string',
            enum: [...ENERGY_FINANCING_MODES],
          },
          dry_run: { type: 'boolean' },
        },
        required: ['technology'],
        allOf: [
          {
            anyOf: [
              {
                properties: { fieldId: { type: 'string' } },
                required: ['fieldId'],
              },
              {
                properties: { field_id: { type: 'string' } },
                required: ['field_id'],
              },
            ],
          },
        ],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const technology = stringArgAny(input, 'technology');
        if (!isEnergyTechnology(technology)) {
          return { state, code: 'VALIDATION_ERROR', data: { technology } };
        }
        const financingArg = stringArgAny(input, 'financing');
        const financing = financingArg.length === 0 ? 'own' : financingArg;
        if (!isEnergyFinancing(financing)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { financing },
          };
        }
        const acresArg = input['acres'];
        const ignoredArgs =
          typeof acresArg === 'number' && Number.isFinite(acresArg)
            ? ['acres']
            : [];
        const result = convertFieldToEnergy(
          state,
          stringArgAny(input, 'fieldId', 'field_id'),
          technology,
          state.clock,
          typeof acresArg === 'number' && Number.isFinite(acresArg)
            ? acresArg
            : undefined,
          financing,
        );
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: {
                technology,
                ...(result.data ?? {}),
                ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
              },
            }
          : {
              state,
              code: result.code,
              data: {
                technology,
                ...(result.data ?? {}),
                ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
              },
            };
      },
    },
  },
  {
    order: 132,
    tool: {
      name: 'settle_energy_contracts',
      domain: 'markets',
      action: 'settle_energy_contracts',
      phase: 'M/A/E',
      description:
        'Collect one year of contracted solar/wind revenue for all converted fields; each site settles at most once per year.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          dry_run: { type: 'boolean' },
        },
      },
      invoke: (state) => {
        const lienBlock = energySettlementLienBlock(state);
        if (lienBlock !== null) {
          return {
            state,
            code: 'SALE_REQUIRES_LIEN_RELEASE',
            data: lienBlock,
          };
        }
        const observedWeather = (day: number) =>
          regimeWeatherForDay(state, day);
        const dailySolarMj = (day: number) =>
          observedWeather(day)?.solarMj ?? Number.NaN;
        const seasonSolarMj = energySeasonSolarMjTotal(
          ENERGY_SETTLEMENT_DAYS,
          dailySolarMj,
        );
        const windMultiplier = windResourceMultiplier(
          windSeasonMeanMs(
            ENERGY_SETTLEMENT_DAYS,
            (day) => observedWeather(day)?.windMs ?? Number.NaN,
          ),
        );
        const result = settleEnergyContracts(state, state.clock, {
          solarMjSeasonTotal: seasonSolarMj,
          dailySolarMj,
          windMultiplier,
        });
        if (!result.ok) {
          return {
            state,
            code: result.code,
            data: { ...(result.data ?? {}) },
          };
        }
        const exportQuote = powerExportQuoteCents(result.state);
        const exportKwh = Number(result.data?.['exportKwh'] ?? 0);
        const exportCreditCents = exportKwh > 0 ? exportQuote.creditCents : 0;
        return {
          state: result.state,
          code: 'OK',
          data: {
            revenueCents: result.revenueCents,
            weatherSource: 'state',
            ...(result.data ?? {}),
            // F-53-1: the on-farm contract is only one leg of the energy
            // cash. Disclose the export leg the meter now holds and the
            // combined annual energy return so reconciliation matches the
            // orientation quote.
            exportCreditCents,
            totalEnergyRevenueCents: result.revenueCents + exportCreditCents,
            ...(exportKwh > 0
              ? {
                  exportCreditQuoteCents: exportQuote.creditCents,
                  enablingTool: 'sell_power_export',
                }
              : {}),
          },
        };
      },
    },
  },
  {
    order: 132.3,
    tool: {
      name: 'meter_standalone_generation',
      domain: 'markets',
      action: 'meter_standalone_generation',
      phase: 'M/A/E',
      description:
        'Credit standalone generator surplus onto the state export meter, bounded by installed generation capacity and requiring a live grid. The metered kWh then settle once through sell_power_export at the engine tariff; caller-supplied prices are never accepted.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          generatedKwh: { type: 'number', minimum: 0 },
        },
        required: ['generatedKwh'],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const generatedKwh = input['generatedKwh'];
        if (
          typeof generatedKwh !== 'number' ||
          !Number.isFinite(generatedKwh) ||
          generatedKwh <= 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'generatedKwh' },
          };
        }
        const power = state.extendedSystems?.power;
        const meteredKwh = standalonePowerSurplusKwh(state, generatedKwh);
        if (meteredKwh <= 0) {
          const gridDown = power !== undefined && !power.gridUp;
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              generatedKwh,
              meteredKwh: 0,
              reason:
                power === undefined
                  ? 'NO_POWER_SEAM'
                  : gridDown
                    ? 'GRID_DOWN'
                    : 'NO_GENERATOR_CAPACITY',
              enablingTool: gridDown ? 'get_power_status' : 'buy_automation',
            },
          };
        }
        const next = creditStandalonePowerSurplus(state, generatedKwh);
        const quote = powerExportQuoteCents(next);
        return {
          state: next,
          code: 'OK',
          data: {
            generatedKwh,
            meteredKwh,
            exportMeterKwh: quote.exportableKwh,
            exportQuote: quote,
            enablingTool: 'sell_power_export',
          },
        };
      },
    },
  },
  {
    order: 132.4,
    tool: {
      name: 'sell_power_export',
      domain: 'markets',
      action: 'sell_power_export',
      phase: 'M/A/E',
      // F-PE-10: expose the settlement tools only on a farm that can hold a
      // metered balance (a power seam or an energy site). A farm with neither
      // keeps the plain surface, while a settled meter stays visible so a
      // replay still reaches the specific ALREADY_SETTLED/NO_POWER_EXPORT code.
      available: exportMeterSurfaceAvailable,
      description:
        'Canonical metered-export settlement tool; settle_power_export is a registered alias of it. Sell metered surplus electricity at the engine tariff. The exportable kWh, tariff and credit are derived from state meter truth; caller price and quantity arguments are ignored.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          priceCents: {
            type: 'number',
            description:
              'Ignored: settlement prices state-metered kWh at the engine tariff (echoed in ignoredArgs).',
          },
          tariffCentsPerKwh: {
            type: 'number',
            description:
              'Ignored: the tariff comes from the catalog-backed engine price (echoed in ignoredArgs).',
          },
          exportKwh: {
            type: 'number',
            description:
              'Ignored: exportable kWh come from the state export meter (echoed in ignoredArgs).',
          },
          dry_run: { type: 'boolean' },
        },
      },
      invoke: (state, args) => settlePowerExportTool(state, args, false),
    },
  },
  {
    order: 132.5,
    tool: {
      name: 'settle_power_export',
      domain: 'markets',
      action: 'settle_power_export',
      phase: 'M/A/E',
      // F-PE-10: the alias shares the canonical availability gate.
      available: exportMeterSurfaceAvailable,
      description:
        'Alias of sell_power_export: settles the same state-metered export balance once, at the engine tariff, with no caller price or quantity authority. Both names share one settlement engine and code.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          priceCents: {
            type: 'number',
            description:
              'Ignored: settlement prices state-metered kWh at the engine tariff (echoed in ignoredArgs).',
          },
          tariffCentsPerKwh: {
            type: 'number',
            description:
              'Ignored: the tariff comes from the catalog-backed engine price (echoed in ignoredArgs).',
          },
          exportKwh: {
            type: 'number',
            description:
              'Ignored: exportable kWh come from the state export meter (echoed in ignoredArgs).',
          },
          dry_run: { type: 'boolean' },
        },
      },
      invoke: (state, args) => settlePowerExportTool(state, args, true),
    },
  },
  {
    order: 133,
    tool: {
      name: 'build_digester',
      domain: 'markets',
      action: 'build_digester',
      phase: 'M/A/E',
      description:
        'Build an on-farm anaerobic digester once the herd is large enough to feed it; the structure carries NAV value.',
      invoke: (state) => {
        const result = buildDigester(state, state.clock);
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: { ...(result.data ?? {}) },
            }
          : {
              state,
              code: result.code,
              data: { ...(result.data ?? {}) },
            };
      },
    },
  },
  {
    order: 134,
    tool: {
      name: 'settle_biogas_revenue',
      domain: 'markets',
      action: 'settle_biogas_revenue',
      phase: 'M/A/E',
      description:
        'Collect one year of biogas contract revenue from an installed digester. The payment is the installed state-derived annual contract; any caller amount is ignored and echoed in ignoredArgs.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          amountCents: {
            type: 'number',
            description:
              'Ignored: the payout is the installed digester annual contract (echoed in ignoredArgs).',
          },
          revenueCents: {
            type: 'number',
            description:
              'Ignored: the payout is the installed digester annual contract (echoed in ignoredArgs).',
          },
          annualRevenueCents: {
            type: 'number',
            description:
              'Ignored: the payout is the installed digester annual contract (echoed in ignoredArgs).',
          },
          flatCashCents: {
            type: 'number',
            description:
              'Ignored: the payout is the installed digester annual contract (echoed in ignoredArgs).',
          },
          priceCents: {
            type: 'number',
            description:
              'Ignored: the biogas contract is flat and state-derived (echoed in ignoredArgs).',
          },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const ignoredArgs = [
          'amountCents',
          'revenueCents',
          'annualRevenueCents',
          'flatCashCents',
          'priceCents',
        ].filter((key) => input[key] !== undefined);
        const result = settleBiogasRevenue(state, state.clock);
        if (!result.ok) {
          return {
            state,
            code: result.code,
            data: {
              ...(result.data ?? {}),
              ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
            },
          };
        }
        const digestateValueCents = (next: typeof state): number =>
          next.inventory
            .filter((lot) => lot.productId === 'digestate')
            .reduce((total, lot) => total + lot.valueCents, 0);
        const coproductCents =
          digestateValueCents(result.state) - digestateValueCents(state);
        const annualRevenueCents =
          typeof result.data?.['annualRevenueCents'] === 'number'
            ? result.data['annualRevenueCents']
            : DIGESTER_ANNUAL_REVENUE_CENTS;
        return {
          state: result.state,
          code: 'OK',
          data: {
            ...(result.data ?? {}),
            revenueCents: annualRevenueCents,
            flatCashCents: annualRevenueCents,
            digestateCoproductCents: coproductCents,
            coproductInventoryCents: coproductCents,
            ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
          },
        };
      },
    },
  },
  {
    order: 135,
    tool: {
      name: 'apply_digestate',
      domain: 'markets',
      action: 'apply_digestate',
      phase: 'M/A/E',
      description:
        'Apply digester digestate to a field, returning nitrogen and organic residue through the soil nutrient path.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const result = applyDigestate(
          state,
          stringArgAny(input, 'fieldId', 'field_id'),
          state.clock,
        );
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: { ...(result.data ?? {}) },
            }
          : {
              state,
              // Engine guard codes must stay inside the registered tool-code
              // vocabulary or the dispatcher classifies them as harness faults.
              code:
                result.code === 'NO_DIGESTATE_INPUT'
                  ? 'INVENTORY_SHORT'
                  : result.code,
              data: {
                ...(result.data ?? {}),
                ...(result.code === 'NO_DIGESTATE_INPUT'
                  ? { engineCode: result.code }
                  : {}),
              },
            };
      },
    },
  },
  {
    order: 136,
    tool: {
      name: 'get_enterprise_status',
      domain: 'markets',
      action: 'get_enterprise_status',
      phase: '*',
      description:
        'Report agritourism events, energy sites with conversion and annual revenue, digesters, apiary colonies/contracts, fish ponds, and the published offering catalogue.',
      invoke: (state) => {
        const energySites =
          state.extendedSystems?.diversified?.energySites ?? [];
        // EN-WIN-09: the status hint names the settlement tool only while a
        // site is actually unsettled for this crop year.
        const hasDueEnergySite = energySites.some(
          (site) => site.lastSettledYearIndex !== state.clock.yearIndex,
        );
        // EN-WIN-07: publish today's prospective wind multiplier from the same
        // regime-resolved weather the settlement will meter.
        const prospectiveWindMultiplier = windResourceMultiplier(
          windSeasonMeanMs(
            ENERGY_SETTLEMENT_DAYS,
            (day) => regimeWeatherForDay(state, day)?.windMs ?? Number.NaN,
          ),
        );
        const firstConvertibleField = state.fields.find(
          (field) => field.energyUse === undefined,
        );
        return {
          state,
          code: 'OK',
          data: {
            sharedCostAllocation: ledgerCostByEnterprise(state.ledger),
            diversified: state.extendedSystems?.diversified ?? {
              events: [],
              energySites: [],
              digesters: [],
            },
            diversifiedObservation: diversifiedObservationBlock(state),
            apiary: {
              colonies: state.apiary.length,
              liveColonies: state.apiary.filter(
                (hive) => hive.colony.population > 0,
              ).length,
              seams: state.apiarySeams?.length ?? 0,
              contracts: (state.apiaryContracts ?? []).map((contract) => ({
                id: contract.id,
                status: contract.status,
              })),
            },
            aquaculture: (() => {
              const ponds = state.extendedSystems?.aquaculture?.ponds ?? [];
              return {
                pondCount: ponds.length,
                ponds: ponds.map((pond) => {
                  const status = fishPondStatus(pond, state.clock);
                  return {
                    id: pond.id,
                    fieldId: pond.fieldId,
                    acres: pond.acres,
                    fingerlings: status.fingerlings,
                    healthPct: status.healthPct,
                    growthDays: status.growthDays,
                    harvestReady: status.harvestReady,
                  };
                }),
                cumulativeCapitalCents: ponds.reduce((total, pond) => {
                  const structure = state.structures.find(
                    (candidate) => candidate.id === pond.id,
                  );
                  return total + (structure?.resaleValueCents ?? 0);
                }, 0),
                ...(ponds.length === 0
                  ? { enablingTool: 'get_fish_pond_status' }
                  : {}),
              };
            })(),
            energyEconomics: Object.fromEntries(
              ENERGY_TECHNOLOGIES.map((technology) => {
                const site = energySites.find(
                  (candidate) => candidate.technology === technology,
                );
                const condition =
                  site === undefined
                    ? undefined
                    : state.structures.find(
                        (candidate) => candidate.id === site.id,
                      )?.condition;
                const stagedQuote =
                  firstConvertibleField === undefined
                    ? null
                    : (() => {
                        const quote = energyConversionQuote(
                          state,
                          firstConvertibleField.id,
                          technology,
                        );
                        return {
                          fieldId: quote.fieldId,
                          acres: quote.acres,
                          capitalCents: quote.capitalCents,
                          annualRevenueCents: quote.annualRevenueCents,
                          minStageAcres: quote.minStageAcres,
                          minCapitalCents: quote.minCapitalCents,
                          affordableAcres: quote.affordableAcres,
                          affordable: quote.affordable,
                          paybackBasis: quote.paybackBasis,
                        };
                      })();
                return [
                  technology,
                  {
                    ...ENERGY_ECONOMICS[technology],
                    // F18-08: expose the lifecycle split before the investment
                    // so the decommission liability is visible pre-conversion.
                    resaleShare: DIVERSIFIED_RESALE_SHARE,
                    decommissionShare: DIVERSIFIED_DECOMMISSION_SHARE,
                    resaleValueCentsPerAcre: Math.round(
                      ENERGY_ECONOMICS[technology].capitalCentsPerAcre *
                        DIVERSIFIED_RESALE_SHARE,
                    ),
                    decommissionLiabilityCentsPerAcre: Math.round(
                      ENERGY_ECONOMICS[technology].capitalCentsPerAcre *
                        DIVERSIFIED_DECOMMISSION_SHARE,
                    ),
                    paybackYears: energyPaybackYears(
                      technology,
                      site,
                      condition,
                    ),
                    paybackBasis:
                      site?.lastSettledKwhGenerated === undefined
                        ? 'catalog'
                        : 'metered',
                    navDeltaCentsPerAcre:
                      energyNavDeltaCentsPerAcre(technology),
                    financingModes: [...ENERGY_FINANCING_MODES],
                    leaseCapitalCentsPerAcre: 0,
                    leaseAnnualRevenueCentsPerAcre:
                      energyLeaseAnnualRevenueCentsPerAcre(technology),
                    leaseNavDeltaCentsPerAcre: energyNavDeltaCentsPerAcre(
                      technology,
                      'lease',
                    ),
                    minStageAcres: ENERGY_MIN_STAGE_ACRES,
                    minCapitalCents:
                      ENERGY_ECONOMICS[technology].capitalCentsPerAcre *
                      ENERGY_MIN_STAGE_ACRES,
                    stagedQuote,
                  },
                ];
              }),
            ),
            energyShortfallNote: energyShortfallLoadSheddingNote(state),
            // F-PE-05: the export meter balance is cash an agent can claim
            // once at the engine tariff; publish it beside the site status.
            powerExport: (() => {
              const quote = powerExportQuoteCents(state);
              return {
                exportMeterKwh: quote.exportableKwh,
                exportTariffCentsPerKwh: quote.tariffCentsPerKwh,
                exportCreditCents: quote.creditCents,
                exportGridDown: quote.gridDown,
                settlementDueDay: ENERGY_SETTLEMENT_DAYS,
                ...(quote.exportableKwh > 0
                  ? { enablingTool: 'sell_power_export' }
                  : {}),
              };
            })(),
            energyWeather: {
              ...(() => {
                const weather = regimeWeatherForDay(state, state.clock.day);
                return {
                  day: state.clock.day,
                  solarMjToday: weather?.solarMj ?? 0,
                  windMs: weather?.windMs ?? 0,
                };
              })(),
              settlementDays: ENERGY_SETTLEMENT_DAYS,
              // F-53-5: the decommission payable is discharged on divestiture,
              // not by a scheduled end-of-life pass.
              decommissionDischargeTrigger: 'retire_enterprise',
              source: 'weatherForRunDay',
              prospectiveWindMultiplier,
              ...(hasDueEnergySite
                ? { enablingTool: 'settle_energy_contracts' }
                : { enablingTool: null }),
            },
            energySiteStatus: energySites.map((site) => {
              const structure = state.structures.find(
                (candidate) => candidate.id === site.id,
              );
              const condition = structure?.condition ?? 100;
              const settledThisYear =
                site.lastSettledYearIndex === state.clock.yearIndex;
              return {
                id: site.id,
                fieldId: site.fieldId,
                technology: site.technology,
                financing: site.financing ?? 'own',
                condition,
                capacityKw:
                  site.capacityKw ??
                  site.acres *
                    ENERGY_METER_PROFILES[site.technology].capacityKwPerAcre,
                performanceRatio:
                  site.performanceRatio ??
                  ENERGY_METER_PROFILES[site.technology].performanceRatio,
                conditionFactor: energyCapacityFactor(condition),
                contractedFloorShare: ENERGY_CONTRACTED_FLOOR_SHARE,
                gridExportShare: ENERGY_GRID_EXPORT_SHARE,
                settlementDueDay: ENERGY_SETTLEMENT_DAYS,
                lastSettledYearIndex: site.lastSettledYearIndex ?? null,
                lastSettledSolarMjTotal: site.lastSettledSolarMjTotal ?? null,
                lastSettledWindMultiplier:
                  site.lastSettledWindMultiplier ?? null,
                lastSettledKwhGenerated: site.lastSettledKwhGenerated ?? null,
                paybackYears: energyPaybackYears(
                  site.technology,
                  site,
                  condition,
                ),
                paybackBasis:
                  site.lastSettledKwhGenerated === undefined
                    ? 'catalog'
                    : 'metered',
                energyWindReferenceMs: ENERGY_WIND_REFERENCE_MS,
                prospectiveWindMultiplier:
                  site.technology === 'wind' ? prospectiveWindMultiplier : null,
                settledThisYear,
                decommissionLiabilityCents: site.decommissionLiabilityCents,
                enablingTool: settledThisYear
                  ? null
                  : 'settle_energy_contracts',
              };
            }),
            energyDecisionComparison: {
              note: 'energy navDeltaCentsPerAcre is priced against holding the capital; compare it with the crop margin forgone on the field before converting',
              energyNavDeltaCentsPerAcre: Object.fromEntries(
                ENERGY_TECHNOLOGIES.map((technology) => [
                  technology,
                  energyNavDeltaCentsPerAcre(technology),
                ]),
              ),
              energyLeaseNavDeltaCentsPerAcre: Object.fromEntries(
                ENERGY_TECHNOLOGIES.map((technology) => [
                  technology,
                  energyNavDeltaCentsPerAcre(technology, 'lease'),
                ]),
              ),
              cropBaselineTool: 'get_field_status',
            },
            digesterStatus: (() => {
              const digester =
                state.extendedSystems?.diversified?.digesters?.[0];
              const head = state.livestock.reduce(
                (total, herd) => total + herd.head,
                0,
              );
              const digestateLots = state.inventory.filter(
                (lot) => lot.productId === DIGESTATE_PRODUCT_ID,
              );
              const structure = state.structures.find(
                (candidate) => candidate.id === digester?.id,
              );
              const settledThisYear =
                digester !== undefined &&
                digester.lastSettledYearIndex === state.clock.yearIndex;
              const gateMet = head >= DIGESTER_MIN_HEAD;
              return {
                installed: digester !== undefined,
                digesterId: digester?.id ?? null,
                herdHead: head,
                requiredHead: DIGESTER_MIN_HEAD,
                headShortfall: Math.max(0, DIGESTER_MIN_HEAD - head),
                gateMet: head >= DIGESTER_MIN_HEAD,
                flatRevenue: BIOGAS_REVENUE_IS_FLAT,
                annualRevenueCents:
                  digester?.annualRevenueCents ?? DIGESTER_ANNUAL_REVENUE_CENTS,
                immediateNavDeltaCents: digesterNavDeltaCents(),
                oneSeasonNavDeltaCents: digesterOneSeasonNavDeltaCents(head),
                feedstockKgPerHeadPerSeason:
                  DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON,
                requiredFeedstockKg: Math.max(
                  1,
                  head * DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON,
                ),
                herdManureKg: herdManureKg(state),
                digestateKgPerHeadPerSeason: DIGESTATE_KG_PER_HEAD_PER_SEASON,
                digestateRateKgPerAcre: DIGESTATE_RATE_KG_PER_ACRE,
                decommissionLiabilityCents:
                  digester?.decommissionLiabilityCents ?? 0,
                condition: structure?.condition ?? null,
                settlementDueDay: ENERGY_SETTLEMENT_DAYS,
                lastSettledYearIndex: digester?.lastSettledYearIndex ?? null,
                settledThisYear,
                digestateLots: digestateLots.map((lot) => ({
                  lotId: lot.id,
                  quantityKg: lot.quantity,
                  valueCents: lot.valueCents,
                })),
                enablingTool:
                  digester === undefined
                    ? gateMet
                      ? 'build_digester'
                      : 'buy_livestock'
                    : settledThisYear
                      ? digestateLots.some((lot) => lot.quantity > 0)
                        ? 'apply_digestate'
                        : null
                      : 'settle_biogas_revenue',
              };
            })(),
            standalonePowerSurplus: {
              advisory: false,
              enablingTool: 'meter_standalone_generation',
              creditTool: 'sell_power_export',
              boundedKwhForNominalDay: standalonePowerSurplusKwh(state, 24_000),
            },
            decommissionLiabilityCents:
              diversifiedDecommissionLiabilityCents(state),
            offerings: AGRITOURISM_OFFERINGS,
            agritourism: (() => {
              const clock = state.clock;
              const phase = clock.phase === 'night' ? 'evening' : clock.phase;
              const phaseCapCents = agritourismPhaseCapCents(phase);
              const phaseRecord =
                state.extendedSystems?.diversified?.agritourismPhase;
              const samePhase =
                phaseRecord !== undefined &&
                phaseRecord.yearIndex === clock.yearIndex &&
                phaseRecord.day === clock.day &&
                phaseRecord.phase === phase;
              const phaseRecordedCents = samePhase ? phaseRecord.cents : 0;
              const ancillary = state.extendedSystems?.ancillary;
              const seasonIncomeCents =
                ancillary?.capYearIndex === clock.yearIndex
                  ? (ancillary?.incomeCents ?? 0)
                  : 0;
              const owner = ownerHoursForState(state);
              return {
                day: clock.day,
                phase,
                headsRequiringPolicy: AGRITOURISM_NO_COVER_HEADS_PER_DAY,
                liabilityCentsPerHead: AGRITOURISM_LIABILITY_CENTS_PER_HEAD,
                maxHeadsPerDay: MAX_AGRITOURISM_HEADS_PER_DAY,
                ownerHoursBudget: owner.ownerHoursBudget,
                ownerHoursUsed: owner.ownerHoursUsed,
                remainingOwnerHours: Math.max(
                  0,
                  owner.ownerHoursBudget - owner.ownerHoursUsed,
                ),
                phaseCapCents,
                phaseRecordedCents,
                remainingPhaseCapCents: Math.max(
                  0,
                  phaseCapCents - phaseRecordedCents,
                ),
                seasonCapCents: SEASON_ANCILLARY_CAP_CENTS,
                seasonIncomeCents,
                seasonRemainingCents:
                  seasonAncillaryRemainingCents(seasonIncomeCents),
                standingDeltaScope: AGRITOURISM_STANDING_DELTA_SCOPE,
                dominanceAdvisory: true,
                offerings: Object.fromEntries(
                  Object.values(AGRITOURISM_OFFERINGS).map((offering) => [
                    offering.id,
                    {
                      ...offering,
                      inSeasonToday:
                        clock.day >= offering.seasonStartDay &&
                        clock.day <= offering.seasonEndDay,
                      headsRequiringPolicy: AGRITOURISM_NO_COVER_HEADS_PER_DAY,
                      liabilityCentsPerHead:
                        AGRITOURISM_LIABILITY_CENTS_PER_HEAD,
                    },
                  ]),
                ),
                enablingTool: 'offer_agritourism',
              };
            })(),
          },
        };
      },
    },
  },
  {
    order: 136.5,
    tool: {
      name: 'get_flower_enterprise_budget',
      domain: 'markets',
      action: 'get_flower_enterprise_budget',
      phase: '*',
      description:
        'Read the state-derived flower-enterprise budget for one flower crop or all flower crops in a year: revenue with posting ids, the per-crop labour/cooler/packing/cull-loss cost stack with provenance, margin, cull share and demand headroom.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const yearRaw = numberArg(input, 'yearIndex', NaN);
        const yearIndex =
          Number.isSafeInteger(yearRaw) && yearRaw >= 0
            ? yearRaw
            : state.clock.yearIndex;
        const cropId = stringArgAny(input, 'cropId', 'crop_id');
        if (cropId.length > 0) {
          const budget = flowerEnterpriseBudget(state, cropId, yearIndex);
          return {
            state,
            code: budget === null ? 'UNKNOWN_ID' : 'OK',
            data: {
              cropId,
              yearIndex,
              budget,
            },
          };
        }
        return {
          state,
          code: 'OK',
          data: flowerEnterpriseObservation(state, yearIndex),
        };
      },
    },
  },
  {
    order: 136.55,
    tool: {
      name: 'dispose_flower_lot',
      domain: 'markets',
      action: 'dispose_flower_lot',
      phase: 'M/A/E',
      description:
        'Dispose of cull or unsellable ornamental bunches: the default paid disposal posts the published per-bunch loss and removes the bunches, while passing facilityId diverts a cull flower lot into a compost windrow through the same feedstock authority as manage_manure action=pile. Never mints cash and accepts flower lot ids only.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        const quantityRaw = numberArg(input, 'quantity', 0);
        const quantity = quantityRaw > 0 ? Math.floor(quantityRaw) : undefined;
        const facilityId = stringArgAny(input, 'facilityId', 'facility_id');
        if (facilityId.length > 0) {
          const created = buildCompostPile(state, facilityId, 0, state.clock, {
            lotId,
            ...(quantity === undefined ? {} : { bunches: quantity }),
          });
          if (!created.ok) {
            return {
              state,
              code: created.code,
              data: { lotId, facilityId },
            };
          }
          return {
            state: created.state,
            code: 'OK',
            data: { destination: 'compost', ...created.data },
          };
        }
        const disposed = disposeFlowerLot(state, lotId, quantity);
        if (!disposed.ok) {
          return { state, code: disposed.code, data: { lotId } };
        }
        return {
          state: disposed.state,
          code: 'OK',
          data: { destination: 'disposal', ...disposed.data },
        };
      },
    },
  },
  {
    order: 136.6,
    tool: {
      name: 'settle_florist_demand',
      domain: 'markets',
      action: 'settle_florist_demand',
      phase: 'M/A/E',
      description:
        'Settle held flower bunches to the florist within the seed-derived daily demand headroom using the same florist_direct premium, standing, bunching labour and 2,400-bunch/day channel cap as sell_direct; a request above headroom is refused with CAPACITY_EXCEEDED and the untouched lot keeps its earned grade. Caller headroom, capacity and price arguments are ignored.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const cropId = stringArgAny(input, 'cropId', 'crop', 'crop_id');
        const headroom = flowerDemandHeadroom(state, cropId);
        const requestedArg = numberArg(
          input,
          'quantity',
          numberArg(input, 'qty', Number.NaN),
        );
        const requestedBunches =
          Number.isFinite(requestedArg) && requestedArg >= 0
            ? Math.floor(requestedArg)
            : (headroom?.headroomBunches ?? 0);
        const ignoredArgs = [
          'headroomBunches',
          'demandCapBunches',
          'capacityBunches',
          'priceCents',
          'price',
          // The sale grade is persisted on the lot; a caller label is never read.
          'grade',
        ].filter((key) => input[key] !== undefined);
        const result = settleFloristDemand(state, cropId, requestedBunches);
        return {
          state: result.ok ? result.state : state,
          code: result.code,
          data: {
            ...result.data,
            ...(result.code === 'CAPACITY_EXCEEDED'
              ? { enablingTool: 'manage_storage action=hold_flowers' }
              : {}),
            ignoredArgs,
          },
        };
      },
    },
  },
  {
    order: 137,
    tool: {
      name: 'retire_enterprise',
      domain: 'markets',
      action: 'retire_enterprise',
      phase: 'M/A/E',
      description:
        'Divest one enterprise (livestock, apiary, energy or digester) so a two-enterprise farm can drop a seeded third line; removes its assets and records.',
      // Hand-written because the generated closed argument schema has no
      // enterprise alias keys, which rejects the documented `target` form.
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          target: { type: 'string' },
          enterpriseId: { type: 'string' },
          enterprise: { type: 'string' },
          id: { type: 'string' },
          dry_run: { type: 'boolean' },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const target = stringArgAny(
          input,
          'enterpriseId',
          'target',
          'enterprise',
          'id',
        );
        if (target === 'livestock') {
          const retiredHerdIds = state.livestock.map((herd) => herd.id);
          if (state.livestock.filter((herd) => herd.head > 0).length === 0) {
            return { state, code: 'NOT_FOUND', data: { target } };
          }
          const retirement = retireLivestockEnterprise(state, retiredHerdIds);
          return {
            state: retirement.state,
            code: 'OK',
            data: {
              target,
              retired: retiredHerdIds.length,
              retiredHerdIds,
              cancelledWorkOrderIds: retirement.cancelledWorkOrderIds,
              closedSessionIds: retirement.closedSessionIds,
              removedAutomationRuleIds: retirement.removedAutomationRuleIds,
              culledGeneticsRecordIds: retirement.culledGeneticsRecordIds,
            },
          };
        }
        if (target === 'apiary') {
          if (state.apiary.length === 0) {
            return { state, code: 'NOT_FOUND', data: { target } };
          }
          return {
            state: {
              ...state,
              apiary: [],
              apiarySeams: [],
              apiaryContracts: (state.apiaryContracts ?? []).map(
                (contract) => ({
                  ...contract,
                  status: 'settled' as const,
                  fulfilledColonies: 0,
                }),
              ),
            },
            code: 'OK',
            data: { target, retired: state.apiary.length },
          };
        }
        if (target === 'energy' || target === 'digester') {
          const result = retireDiversifiedEnterprise(
            state,
            state.clock,
            target,
          );
          return result.ok
            ? { state: result.state, code: 'OK', data: result.data }
            : { state, code: result.code, data: result.data };
        }
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            target,
            validTargets: ['livestock', 'apiary', 'energy', 'digester'],
          },
        };
      },
    },
  },
];
