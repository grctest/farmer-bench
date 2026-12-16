import { staticPlugin } from '@elysia/static';
import type { Elysia } from 'elysia';

// @lat: [[operator-dashboard#Operator dashboard#Server composition#Security and static serving#Static client serving]]
export async function staticRoutes(assets: string): Promise<Elysia> {
  return staticPlugin({
    assets,
    prefix: '/',
    indexHTML: true,
  });
}
