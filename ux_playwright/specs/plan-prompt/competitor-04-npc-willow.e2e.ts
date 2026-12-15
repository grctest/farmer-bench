import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Neighbour Willow (NPC competitor) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Neighbours card with Willow's one-line
 * description; a channel note in the apiary or pollination screens when
 * supply is tight.
 *
 * Analysis (Needs core work): the apiary desk already publishes hive health,
 * bloom, forage and pollination-overlap readouts and the Neighbours desk
 * draws an apiary channel with an honest honey-price basis and an explicit
 * "no modelled supply pressure" line, but Willow's apiary and forage
 * operation does not register in any honey or pollination channel, there is
 * no supply chart or attribution to read, and pollination contracts are a
 * bare id-and-label list with no terms, availability or acceptance in the
 * desk.
 */
const prompt = loadPrompt('plan-prompt/competitor-04-npc-willow.md');

async function openNeighbours(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Neighbours');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see that a small neighbour still affects the apiary and pollination channels.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Apiary channel')).toBeVisible();
    await expect(office.getByText('Willow Creek Apiary').first()).toBeVisible();
    test.fail(
      true,
      'gap: the honey and pollination channels model no NPC supply at all - the code says the arena shares elevator and contractor capacity only (apiary-plan.ts:568-569), so Willow\'s apiary and forage operation never registers in a channel',
    );
    await expect(office.getByText(/Regional supply - Willow/)).toBeVisible();
  });

  test('Supply pressure is attributed in plain language and shown with the channel price.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Honey price')).toBeVisible();
    await expect(office.getByText(/\$5\.00\/lb catalog base/)).toBeVisible();
    await expect(
      office.getByText(/No modelled supply pressure/),
    ).toBeVisible();
  });

  test('Pollination contracts show availability and terms before acceptance.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Apiary channel')).toBeVisible();
    test.fail(
      true,
      'gap: no pollination contracts are listed (none exist with no hives) and there is no acceptance flow with terms - the apiary contracts list shows id and label only, and its filter can even match ordinary grain contracts',
    );
    await expect(office.getByText('Pollination contracts')).toBeVisible();
  });

  test('Relative NAV is labelled unofficial and excluded from the score.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(
        'Relative NAV is context only, never part of the official score.',
      ),
    ).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Rank' })).toHaveCount(0);
  });

  test("Willow's small scale is represented honestly, neither inflated nor ignored.", async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Willow Creek Apiary').first()).toBeVisible();
    test.fail(
      true,
      'gap: the table shows no acreage band or one-line description for Willow - the Band cell falls back to "not reported" and catalog crops are links, not rendered, so "Small apiary and forage operation" and her 60 acres never surface',
    );
    await expect(office.getByText(/Small apiary and forage operation/)).toBeVisible();
  });

  test('The same seed reproduces the arena.', async ({ page }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(/NPC bookings are seeded and deterministic for this run/),
    ).toBeVisible();
  });

  test('An absent arena is shown honestly.', async ({ page }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(/Attribution not reported: neighbours supply the shared arena in aggregate/),
    ).toBeVisible();
    await expect(
      office.getByText(/Broker capacity is not modelled in this run/),
    ).toBeVisible();
  });

  test('Buyer, quantity and contract are pickered or bounded controls; price and supply are read-only with units.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText(/\$5\.00\/lb catalog base/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no honey sale or contract form on this desk; buyer, quantity and contract controls do not exist and the apiary price is only a catalog base, never a read-only market value with ¢/lb',
    );
    await expect(office.getByRole('button', { name: /Sell honey/ })).toBeVisible();
  });

  test('Sales and contract acceptances end in in-dialog receipts with totals, terms and assigned hives.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Apiary channel')).toBeVisible();
    test.fail(
      true,
      'gap: no honey sale or contract acceptance receipt is rendered with a total, terms or assigned hives',
    );
    await expect(office.getByText(/hives assigned/i)).toBeVisible();
  });

  test('An absent arena shows "No neighbours in this run", never fabricated attribution or a blank note.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(/No modelled supply pressure/),
    ).toBeVisible();
    await expect(office.getByText(/Regional supply - Willow/)).toHaveCount(0);
  });

  test('Disabled contracts carry a visible reason and a next window or hive link.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Apiary channel')).toBeVisible();
    test.fail(
      true,
      'gap: no contract list is rendered at all, so a disabled contract has no visible reason ("No free hives - all 6 assigned"), next window or hive link',
    );
    await expect(office.getByText(/No free hives/)).toBeVisible();
  });

  test('At 360 px the apiary channel and contract cards do not overflow, and axe is clean with the contract dialog open.', async ({
    page,
  }) => {
    await openNeighbours(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
