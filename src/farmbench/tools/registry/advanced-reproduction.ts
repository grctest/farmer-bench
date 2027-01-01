/** Tools for advanced reproduction protocols and embryo transfer. */
import {
  advancedReproductionAlerts,
  breedable,
  isSyncProtocolId,
  normalizeSyncProtocolId,
  reproductionReadiness,
  scheduleSyncProtocol,
  syncProtocolCatalogue,
  transferEmbryo,
} from '../../engine/advanced-reproduction.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

const REPRODUCTION_PROTOCOL_KEYS = {
  herdId: { type: 'string' },
  herd_id: { type: 'string' },
  protocolId: { type: 'string' },
  protocol_id: { type: 'string' },
  semenSku: { type: 'string', enum: ['bargain', 'standard', 'premium'] },
  semen_sku: { type: 'string', enum: ['bargain', 'standard', 'premium'] },
  sireId: { type: 'string' },
  sire_id: { type: 'string' },
  nitrogenTankLevelPct: { type: 'number', minimum: 0, maximum: 100 },
  nitrogen_tank_level_pct: { type: 'number', minimum: 0, maximum: 100 },
  dry_run: { type: 'boolean' },
} as const;

const EMBRYO_TRANSFER_KEYS = {
  donorHerdId: { type: 'string' },
  donor_herd_id: { type: 'string' },
  donor_id: { type: 'string' },
  donorId: { type: 'string' },
  recipientHerdId: { type: 'string' },
  recipient_herd_id: { type: 'string' },
  recipient_id: { type: 'string' },
  recipientId: { type: 'string' },
  dry_run: { type: 'boolean' },
} as const;

const REPRODUCTION_STATUS_KEYS = {
  herdId: { type: 'string' },
  herd_id: { type: 'string' },
  cursor: { type: 'integer', minimum: 0 },
  limit: { type: 'integer', minimum: 1, maximum: 25 },
} as const;

// @lat: [[livestock-systems#Livestock systems#Advanced reproduction]]
/** Tool entries for the advanced-reproduction surface. */
export const advancedReproductionToolEntries: readonly OrderedToolDefinition[] =
  [
    {
      order: 94.9,
      tool: {
        name: 'schedule_sync_protocol',
        domain: 'livestock',
        action: 'schedule_sync_protocol',
        phase: 'M/A/E',
        description:
          'Schedule a paid ovsynch (10-day), presynch (14-day) or cosynch (7-day) timed-AI protocol on a breedable herd, with optional sireId, semenSku (bargain/standard/premium) and nitrogenTankLevelPct. Timed AI resolves at Night on or after the published 7/10/14-day AI date.',
        inputSchema: {
          type: 'object',
          additionalProperties: false,
          properties: REPRODUCTION_PROTOCOL_KEYS,
        },
        invoke: (state, args) => {
          const input = asRecord(args);
          const herdId = stringArgAny(input, 'herdId', 'herd_id');
          const rawProtocolId = stringArgAny(
            input,
            'protocolId',
            'protocol_id',
          );
          const protocolId = normalizeSyncProtocolId(rawProtocolId);
          if (protocolId === null || !isSyncProtocolId(rawProtocolId)) {
            return {
              state,
              code: 'UNKNOWN_PRODUCT',
              data: { herdId, protocolId: rawProtocolId },
            };
          }
          const semenSku = stringArgAny(input, 'semenSku', 'semen_sku');
          const sireId = stringArgAny(input, 'sireId', 'sire_id');
          const rawNitrogen =
            input['nitrogenTankLevelPct'] ?? input['nitrogen_tank_level_pct'];
          const nitrogenTankLevelPct =
            typeof rawNitrogen === 'number' && Number.isFinite(rawNitrogen)
              ? rawNitrogen
              : undefined;
          const result = scheduleSyncProtocol(
            state,
            herdId,
            protocolId,
            state.clock,
            {
              ...(sireId === '' ? {} : { sireId }),
              ...(semenSku === '' ? {} : { semenSku }),
              ...(nitrogenTankLevelPct === undefined
                ? {}
                : { nitrogenTankLevelPct }),
            },
          );
          return result.ok
            ? { state: result.state, code: 'OK', data: result.data }
            : {
                state,
                code: result.code,
                data: {
                  ...(result.data ?? {}),
                  herdId,
                  protocolId: rawProtocolId,
                },
              };
        },
      },
    },
    {
      order: 94.91,
      tool: {
        name: 'transfer_embryo',
        domain: 'livestock',
        action: 'transfer_embryo',
        phase: 'M/A/E',
        description:
          'Perform one paid embryo transfer between a ready donor herd and a compatible open recipient herd. Success is seeded; the recipient may become bred and the calf inherits the donor EPDs.',
        inputSchema: {
          type: 'object',
          additionalProperties: false,
          properties: EMBRYO_TRANSFER_KEYS,
        },
        invoke: (state, args, context) => {
          const input = asRecord(args);
          const donorHerdId = stringArgAny(
            input,
            'donorHerdId',
            'donor_herd_id',
            'donor_id',
            'donorId',
          );
          const recipientHerdId = stringArgAny(
            input,
            'recipientHerdId',
            'recipient_herd_id',
            'recipient_id',
            'recipientId',
          );
          const seed =
            typeof context?.seed === 'string' ? context.seed : 'farmbench';
          const result = transferEmbryo(
            state,
            donorHerdId,
            recipientHerdId,
            state.clock,
            seed,
          );
          return result.ok
            ? { state: result.state, code: 'OK', data: result.data }
            : {
                state,
                code: result.code,
                data: {
                  ...(result.data ?? {}),
                  donorHerdId,
                  recipientHerdId,
                },
              };
        },
      },
    },
    {
      order: 94.92,
      tool: {
        name: 'get_advanced_reproduction_status',
        domain: 'livestock',
        action: 'get_advanced_reproduction_status',
        phase: '*',
        readOnly: true,
        description:
          'Report synchronisation protocols, embryo transfers, per-herd breeding readiness and the protocol catalogue. Lists every breedable herd (plus any herd with reproduction history), not only herds already booked. Optional herdId filters to one herd; cursor/limit page the herd list. Read-only.',
        inputSchema: {
          type: 'object',
          additionalProperties: false,
          properties: REPRODUCTION_STATUS_KEYS,
        },
        invoke: (state, args) => {
          const input = asRecord(args);
          const herdId = stringArgAny(input, 'herdId', 'herd_id');
          if (
            herdId !== '' &&
            !state.livestock.some((herd) => herd.id === herdId)
          ) {
            return {
              state,
              code: 'UNKNOWN_ID',
              data: {
                herdId,
                availableHerdIds: state.livestock.map((herd) => herd.id),
              },
            };
          }
          const rawCursor = input['cursor'];
          const cursor =
            typeof rawCursor === 'number' && Number.isFinite(rawCursor)
              ? Math.max(0, Math.floor(rawCursor))
              : 0;
          const rawLimit = input['limit'];
          const limit =
            typeof rawLimit === 'number' && Number.isFinite(rawLimit)
              ? Math.max(1, Math.floor(rawLimit))
              : 25;
          const herds = state.livestock.filter((herd) =>
            herdId === ''
              ? breedable(herd.speciesId) !== null ||
                herd.advancedReproduction !== undefined
              : herd.id === herdId,
          );
          const paged = herds.slice(cursor, cursor + limit);
          const nextCursor =
            cursor + paged.length < herds.length ? cursor + paged.length : null;
          return {
            state,
            code: 'OK',
            data: {
              herds: paged.map((herd) => ({
                herdId: herd.id,
                speciesId: herd.speciesId,
                readiness: reproductionReadiness(herd),
                protocols: herd.advancedReproduction?.protocols ?? [],
                transfers: herd.advancedReproduction?.transfers ?? [],
              })),
              total: herds.length,
              cursor,
              limit,
              nextCursor,
              ...(herdId === '' ? {} : { herdId }),
              pending: advancedReproductionAlerts(state).filter(
                (alert) =>
                  herdId === '' || alert.data?.['herdId'] === herdId,
              ).length,
              protocols: syncProtocolCatalogue(),
              eligibleSpecies: ['dairy_cow', 'beef_cow_calf', 'sheep'],
            },
          };
        },
      },
    },
  ];
