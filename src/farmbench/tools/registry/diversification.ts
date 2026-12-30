/** Agent tools for agritourism, field-to-energy conversion and biogas. */

import { diversifiedObservationBlock } from '../../engine/coop-system.ts';
import {
  AGRITOURISM_OFFERINGS,
  applyDigestate,
  BIOGAS_REVENUE_IS_FLAT,
  buildDigester,
  convertFieldToEnergy,
  DIGESTATE_PRODUCT_ID,
  DIGESTER_ANNUAL_REVENUE_CENTS,
  DIGESTER_MIN_HEAD,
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
  retireDiversifiedEnterprise,
  settleBiogasRevenue,
  settleEnergyContracts,
  windResourceMultiplier,
  windSeasonMeanMs,
} from '../../engine/diversified-enterprises.ts';
import {
  flowerDemandHeadroom,
  flowerEnterpriseBudget,
  flowerEnterpriseObservation,
  settleFloristDemand,
} from '../../engine/flower-enterprise.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import {
  powerExportQuoteCents,
  settlePowerExport,
  standalonePowerSurplusKwh,
} from '../../engine/power-system.ts';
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
  const sites = state.extendedSystems?.diversified?.energySites ?? [];
  // Only real pledgeable ids: the export meter is not a recorded collateral,
  // so guarding the bare 'power_export' id could never fire.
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
    result.code === 'GRID_DOWN'
      ? 'PRECONDITION_FAILED'
      : alias && result.code === 'NO_POWER_EXPORT'
        ? 'NOTHING_TO_SETTLE'
        : result.code;
  return {
    state,
    code,
    data: { ...result.data, ...quoteData, ignoredArgs, ...marker },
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
        'Host a seasonal agritourism offering (u_pick, farm_tours, school_visits, harvest_dinner). Posts revenue and labour, bounded by season and daily headcount.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const offeringId = stringArgAny(input, 'offeringId', 'offering_id');
        if (!isAgritourismOffering(offeringId)) {
          return { state, code: 'UNKNOWN_PROGRAM', data: { offeringId } };
        }
        const result = hostAgritourism(
          state,
          offeringId,
          numberArg(input, 'heads', 1),
          state.clock,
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
          acres: { type: 'number' },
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
              data: { technology, ...(result.data ?? {}) },
            }
          : {
              state,
              code: result.code,
              data: { technology, ...(result.data ?? {}) },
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
        return {
          state: result.state,
          code: 'OK',
          data: {
            revenueCents: result.revenueCents,
            weatherSource: 'state',
            ...(result.data ?? {}),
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
    order: 132.4,
    tool: {
      name: 'sell_power_export',
      domain: 'markets',
      action: 'sell_power_export',
      phase: 'M/A/E',
      description:
        'Canonical metered-export settlement tool; settle_power_export is a registered alias of it. Sell metered surplus electricity at the engine tariff. The exportable kWh, tariff and credit are derived from state meter truth; caller price and quantity arguments are ignored.',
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
      description:
        'Alias of sell_power_export: settles the same state-metered export balance once, at the engine tariff, with no caller price or quantity authority. Both names share one settlement engine and code.',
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
        'Collect one year of biogas contract revenue from an installed digester.',
      invoke: (state) => {
        const result = settleBiogasRevenue(state, state.clock);
        if (!result.ok) {
          return { state, code: result.code, data: { ...(result.data ?? {}) } };
        }
        const digestateValueCents = (next: typeof state): number =>
          next.inventory
            .filter((lot) => lot.productId === 'digestate')
            .reduce((total, lot) => total + lot.valueCents, 0);
        const coproductCents =
          digestateValueCents(result.state) - digestateValueCents(state);
        return {
          state: result.state,
          code: 'OK',
          data: {
            ...(result.data ?? {}),
            revenueCents: DIGESTER_ANNUAL_REVENUE_CENTS,
            flatCashCents: DIGESTER_ANNUAL_REVENUE_CENTS,
            digestateCoproductCents: coproductCents,
            coproductInventoryCents: coproductCents,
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
        'Report agritourism events, energy sites with conversion and annual revenue, digesters, apiary colonies/contracts, and the published offering catalogue.',
      invoke: (state) => {
        const energySites =
          state.extendedSystems?.diversified?.energySites ?? [];
        const firstConvertibleField = state.fields.find(
          (field) => field.energyUse === undefined,
        );
        return {
          state,
          code: 'OK',
          data: {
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
              source: 'weatherForRunDay',
              enablingTool: 'settle_energy_contracts',
            },
            energySiteStatus: energySites.map((site) => {
              const structure = state.structures.find(
                (candidate) => candidate.id === site.id,
              );
              const condition = structure?.condition ?? 100;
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
                decommissionLiabilityCents: site.decommissionLiabilityCents,
                enablingTool: 'settle_energy_contracts',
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
                decommissionLiabilityCents:
                  digester?.decommissionLiabilityCents ?? 0,
                condition: structure?.condition ?? null,
                settlementDueDay: 365,
                lastSettledYearIndex: digester?.lastSettledYearIndex ?? null,
                digestateLots: digestateLots.map((lot) => ({
                  lotId: lot.id,
                  quantityKg: lot.quantity,
                  valueCents: lot.valueCents,
                })),
                enablingTool:
                  digester === undefined
                    ? 'buy_livestock'
                    : 'settle_biogas_revenue',
              };
            })(),
            standalonePowerSurplus: {
              advisory: true,
              reason:
                'creditStandalonePowerSurplus is a bounded helper with no public settlement tool; surplus is credited only through metered export settlement',
              enablingTool: 'get_power_status',
              creditTool: 'sell_power_export',
              boundedKwhForNominalDay: standalonePowerSurplusKwh(state, 24_000),
            },
            decommissionLiabilityCents:
              diversifiedDecommissionLiabilityCents(state),
            offerings: AGRITOURISM_OFFERINGS,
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
    order: 136.6,
    tool: {
      name: 'settle_florist_demand',
      domain: 'markets',
      action: 'settle_florist_demand',
      phase: 'M/A/E',
      description:
        'Settle held flower bunches to the florist within the seed-derived annual demand headroom; a request above headroom is refused with CAPACITY_EXCEEDED and unsold supply is culled by the state-derived fallback. Caller headroom, capacity and price arguments are ignored.',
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
          const retired = state.livestock.filter(
            (herd) => herd.head > 0,
          ).length;
          if (retired === 0) {
            return { state, code: 'NOT_FOUND', data: { target } };
          }
          return {
            state: { ...state, livestock: [] },
            code: 'OK',
            data: { target, retired },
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
