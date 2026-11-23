/** Agent tools for agritourism, field-to-energy conversion and biogas. */
import {
  AGRITOURISM_OFFERINGS,
  applyDigestate,
  buildDigester,
  convertFieldToEnergy,
  diversifiedDecommissionLiabilityCents,
  ENERGY_ECONOMICS,
  ENERGY_TECHNOLOGIES,
  energyNavDeltaCentsPerAcre,
  energyPaybackYears,
  energySeasonSolarMjTotal,
  hostAgritourism,
  isAgritourismOffering,
  isEnergyTechnology,
  settleBiogasRevenue,
  settleEnergyContracts,
} from '../../engine/diversified-enterprises.ts';
import { postLedgerEntry } from '../../engine/ledger.ts';
import { weatherForRunDay } from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[tool-catalog#Tool catalog#Markets and logistics]]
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
        'Convert an empty field to a solar or wind installation. Capital is paid up front, the field stops cropping, and annual contract revenue is settled separately.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const technology = stringArgAny(input, 'technology');
        if (!isEnergyTechnology(technology)) {
          return { state, code: 'VALIDATION_ERROR', data: { technology } };
        }
        const result = convertFieldToEnergy(
          state,
          stringArgAny(input, 'fieldId', 'field_id'),
          technology,
          state.clock,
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
      invoke: (state, args) => {
        const seed = stringArgAny(asRecord(args), 'seed') || 'farmbench';
        const seasonSolarMj = energySeasonSolarMjTotal(
          state.clock.day,
          (day) => {
            try {
              return weatherForRunDay({
                seed,
                climate: state.climate,
                yearIndex: state.clock.yearIndex,
                day,
              }).solarMj;
            } catch {
              return Number.NaN;
            }
          },
        );
        const result = settleEnergyContracts(state, state.clock, seasonSolarMj);
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: {
                revenueCents: result.revenueCents,
                ...(result.data ?? {}),
              },
            }
          : { state, code: result.code, data: { ...(result.data ?? {}) } };
      },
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
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: {
                revenueCents: result.revenueCents,
                ...(result.data ?? {}),
              },
            }
          : { state, code: result.code, data: { ...(result.data ?? {}) } };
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
              code: result.code,
              data: { ...(result.data ?? {}) },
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
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          diversified: state.extendedSystems?.diversified ?? {
            events: [],
            energySites: [],
            digesters: [],
          },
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
            ENERGY_TECHNOLOGIES.map((technology) => [
              technology,
              {
                ...ENERGY_ECONOMICS[technology],
                paybackYears: energyPaybackYears(technology),
                navDeltaCentsPerAcre: energyNavDeltaCentsPerAcre(technology),
              },
            ]),
          ),
          decommissionLiabilityCents:
            diversifiedDecommissionLiabilityCents(state),
          offerings: AGRITOURISM_OFFERINGS,
        },
      }),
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
      invoke: (state, args) => {
        const input = asRecord(args);
        const target = stringArgAny(
          input,
          'enterpriseId',
          'target',
          'enterprise',
          'id',
        );
        const diversified = state.extendedSystems?.diversified ?? {
          events: [],
          energySites: [],
          digesters: [],
        };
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
        if (target === 'energy') {
          if (diversified.energySites.length === 0) {
            return { state, code: 'NOT_FOUND', data: { target } };
          }
          const removedIds = new Set(
            diversified.energySites.map((site) => site.id),
          );
          const liabilityCents = diversified.energySites.reduce(
            (total, site) => total + site.decommissionLiabilityCents,
            0,
          );
          const ledger =
            liabilityCents > 0
              ? postLedgerEntry(
                  state.ledger,
                  state.clock,
                  'Release energy decommission liability on divestiture',
                  [
                    {
                      accountId: 'accounts_payable',
                      direction: 'debit',
                      amountCents: liabilityCents,
                    },
                    {
                      accountId: 'other_income',
                      direction: 'credit',
                      amountCents: liabilityCents,
                    },
                  ],
                )
              : state.ledger;
          return {
            state: {
              ...state,
              ledger,
              structures: state.structures.filter(
                (structure) => !removedIds.has(structure.id),
              ),
              fields: state.fields.map((field) => {
                if (field.energyUse === undefined) return field;
                const { energyUse, ...withoutEnergyUse } = field;
                void energyUse;
                return withoutEnergyUse;
              }),
              extendedSystems: {
                ...state.extendedSystems,
                diversified: { ...diversified, energySites: [] },
              },
            },
            code: 'OK',
            data: {
              target,
              retired: removedIds.size,
              releasedDecommissionLiabilityCents: liabilityCents,
            },
          };
        }
        if (target === 'digester') {
          if (diversified.digesters.length === 0) {
            return { state, code: 'NOT_FOUND', data: { target } };
          }
          const removedIds = new Set(
            diversified.digesters.map((digester) => digester.id),
          );
          return {
            state: {
              ...state,
              structures: state.structures.filter(
                (structure) => !removedIds.has(structure.id),
              ),
              extendedSystems: {
                ...state.extendedSystems,
                diversified: { ...diversified, digesters: [] },
              },
            },
            code: 'OK',
            data: { target, retired: removedIds.size },
          };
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
