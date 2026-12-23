/** Tools for advanced reproduction protocols and embryo transfer. */
import {
  advancedReproductionAlerts,
  isSyncProtocolId,
  scheduleSyncProtocol,
  transferEmbryo,
} from '../../engine/advanced-reproduction.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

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
          'Schedule a paid ovsynch, presynch or cosynch timed-AI protocol on a breedable herd. Timed AI resolves on the next Night.',
        invoke: (state, args) => {
          const input = asRecord(args);
          const herdId = stringArgAny(input, 'herdId', 'herd_id');
          const protocolId = stringArgAny(input, 'protocolId', 'protocol_id');
          if (!isSyncProtocolId(protocolId)) {
            return { state, code: 'UNKNOWN_PRODUCT', data: { protocolId } };
          }
          const result = scheduleSyncProtocol(
            state,
            herdId,
            protocolId,
            state.clock,
          );
          return result.ok
            ? { state: result.state, code: 'OK', data: result.data }
            : { state, code: result.code, data: { herdId, protocolId } };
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
          'Perform one paid embryo transfer between two compatible herds. Success is seeded and the recipient may become bred.',
        invoke: (state, args, context) => {
          const input = asRecord(args);
          const donorHerdId = stringArgAny(
            input,
            'donorHerdId',
            'donor_id',
            'donorId',
          );
          const recipientHerdId = stringArgAny(
            input,
            'recipientHerdId',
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
                data: { donorHerdId, recipientHerdId },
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
          'Report synchronisation protocols, embryo transfers and pending timed AI. Optional herdId filters to one herd; cursor/limit page the herd list. Read-only.',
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
          const herds = state.livestock.filter(
            (herd) =>
              herd.advancedReproduction !== undefined &&
              (herdId === '' || herd.id === herdId),
          );
          const paged = herds.slice(cursor, cursor + limit);
          const nextCursor =
            cursor + paged.length < herds.length
              ? cursor + paged.length
              : null;
          return {
            state,
            code: 'OK',
            data: {
              herds: paged.map((herd) => ({
                herdId: herd.id,
                ...herd.advancedReproduction,
              })),
              total: herds.length,
              cursor,
              limit,
              nextCursor,
              ...(herdId === '' ? {} : { herdId }),
              pending: advancedReproductionAlerts(state).length,
            },
          };
        },
      },
    },
  ];
