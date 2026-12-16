import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../../support/probes.ts';

/**
 * Chain reaction and cross-entity propagation - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Farm map chain view, the Spread tab on
 * each entity drawer, the Journal, the neighbour and buyer standing cards, and
 * the Settlement desk when a chain reaches NAV.
 *
 * Analysis (Partially supported): the Office Chains tab and the History
 * complaint chain already separate coincident origins, inspect a hop's
 * carrier and reader, and compute which hops a break would stop, but there is
 * no chain map, no terminal outcome node, no paid break, and a hop is drawn
 * from any id-valued field rather than a proven carrier-read link.
 *
 * Results (prompt_results/consequences/cross-system/03-chain-reaction-and-cross-entity-propagation):
 * gates 9/10 pass (4 partial on F1); findings 1 medium (F1), 2 low (F2, F3).
 */
const prompt = loadPrompt('consequences/cross-system/03-chain-reaction-and-cross-entity-propagation.md');

/** The Farm Office's Chains tab, where the chain map lives. */
async function chains(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Chains');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'Chain map' })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every hop names its carrier, its reader and the day it started.', async ({
    page,
  }) => {
    const office = await chains(page);
    test.fail(
      true,
      'gap: no hop node exists on an unlinked farm, and when one does the hop day is inferred from either record - when neither publishes a day the inspector says "day not published"',
    );
    await expect(office.getByText(/carrier/i)).toBeVisible();
    await expect(office.getByText(/reader/i)).toBeVisible();
    await expect(office.getByText(/day not published|first day/i).first()).toBeVisible();
  });

  test('Coincident failures are never drawn as one chain.', async ({ page }) => {
    const office = await chains(page);
    await expect(
      office.getByText(/No chain yet/i),
      'an unlinked farm draws no chain at all',
    ).toBeVisible();
    test.fail(
      true,
      'gap: no view separates coincident failures with an explicit no-tracked-link note',
    );
    await expect(office.getByText(/no tracked link|separate chains/i)).toBeVisible();
  });

  test('A break shows exactly which hops stop and which continue.', async ({
    page,
  }) => {
    const office = await chains(page);
    test.fail(
      true,
      'gap: the break card has no paid verb - stopAction is a text row and the quote is explicitly unpublished - so no stopped/continuing hop list or receipt exists',
    );
    await expect(office.getByText(/hops it stops|stops:/i)).toBeVisible();
    await expect(office.getByText(/continuing/i)).toBeVisible();
  });

  test('Every affected id appears in the alert or the affected list.', async ({
    page,
  }) => {
    const office = await chains(page);
    test.fail(
      true,
      'gap: the chain view has no affected list and alerts list no reached ids; affected ids that do exist are grouped plain text, not links to their records',
    );
    await expect(office.getByRole('region', { name: /affected/i })).toBeVisible();
  });

  test('No outlet, donation, feed or collateral path escapes the same gate.', async ({
    page,
  }) => {
    const office = await chains(page);
    test.fail(
      true,
      'gap: there is no terminal outcome node for a sale, refusal, liability or NAV effect - terminalIds is computed and never rendered - so no outlet gate is shown',
    );
    await expect(office.getByText(/donation|collateral/i)).toBeVisible();
  });

  test('A chain that matures after the year boundary remains visible.', async ({
    page,
  }) => {
    const office = await chains(page);
    test.fail(
      true,
      'gap: the chain view has no carryover card for a chain that matures next season; only a crossesYear badge exists on a live chain',
    );
    await expect(office.getByText(/carryover|year boundary/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on a node or button label; ids live in the inspector disclosure.', async ({
    page,
  }) => {
    await chains(page);
    await plainLanguage(page);
  });

  test('Every hop shows its carrier, reader, day and severity or an explicit "not reported".', async ({
    page,
  }) => {
    const office = await chains(page);
    // The whole chain view claims "Settled" even where hop values are missing.
    await expect(office.getByText('Settled').first()).toBeVisible();
    test.fail(
      true,
      'gap: no hop node exists and nothing states a missing severity as "not reported" - severity is read only from a literal severity field, and the whole-view settled chip contradicts unpublished hops',
    );
    await expect(office.getByText(/not reported/i)).toBeVisible();
  });

  test('The break confirm lists the hops it stops and the hops it leaves, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    const office = await chains(page);
    test.fail(
      true,
      'gap: no break confirm is reachable from the chain view - there is no paid break, no residual warning, no once-only stamp and no receipt',
    );
    await expect(office.getByText(/hops it leaves|leaves running/i)).toBeVisible();
    await expect(office.getByText(/once-only|receipt/i).first()).toBeVisible();
  });

  test('A disabled break states its reason in text; a test names that broken hops are not re-broken and coincident failures stay separate.', async ({
    page,
  }) => {
    const office = await chains(page);
    test.fail(
      true,
      'gap: no break control exists, so no disabled reason is written and no already-broken hop is guarded',
    );
    await expect(office.getByText(/already broken/i)).toBeVisible();
  });

  test('The map has a keyboard path and a list fallback at 360 px with no horizontal overflow; axe reports no serious or critical violations with the inspector open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Chains');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
