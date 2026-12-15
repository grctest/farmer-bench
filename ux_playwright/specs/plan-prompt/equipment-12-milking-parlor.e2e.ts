import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  batchRollsBack,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Milking parlor - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Morning milking" / "Evening milking" card
 * with a cow queue, a parlor readiness chip and a one-tap Start; a session
 * summary card; a mastitis alert card; a "Milk hold" list for treated cows.
 *
 * Analysis (Partially supported): the Dairy desk and the herd Milk room already
 * show tank temperature with the engine's marks, cooler state, dump share,
 * withdrawal, milk holds, SCC, mastitis cases, milking counts and qualified
 * crew, and the parlor is a real catalog machine with stall gating and
 * calibration; but there is no milking session, no cadence choice, no per-cow
 * view, no summary receipt and no tank headroom, and the actual milking economy
 * settles in the Night tick.
 */
const prompt = loadPrompt('plan-prompt/equipment-12-milking-parlor.md');

/**
 * The Dairy desk. The opening farm has no milking herd, so the desk renders
 * its honest empty state and the milk-room summary counts.
 */
async function dairy(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Dairy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Milk room', { exact: true })).toBeVisible();
  await expect(office.getByText(/No milking herd yet/)).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can run a milking session without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await dairy(page);
    await plainLanguage(page);
    // The dairy verbs are curated player labels, not tool names.
    await expect(office.getByText('Dairy actions')).toBeVisible();
    test.fail(
      true,
      'gap: no milking session exists - collect is a generic herd action with no cow set, cadence, operator picker, preview, stalls or summary',
    );
    await expect(
      office.getByRole('region', { name: 'Milking session' }),
    ).toBeVisible();
  });

  test('Cows on withdrawal are visibly excluded from the tank with a reason and a countdown.', async ({
    page,
  }) => {
    const office = await dairy(page);
    // The milk-room summary does count herds under withdrawal.
    await expect(office.getByText('Withdrawal 0', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no cow queue or tank-exclusion list exists, and with no milking herd the Milk hold readout of the herd milk room is never rendered, so no countdown can be shown',
    );
    await expect(
      office.getByRole('region', { name: 'Milk hold list' }),
    ).toBeVisible();
  });

  test('The cadence choice shows its mastitis-risk and time trade-off before confirming.', async ({
    page,
  }) => {
    const office = await dairy(page);
    test.fail(
      true,
      'gap: setMilkingLivestock exists in the engine (including its 3x note) but no tool or UI exposes the 2x/3x cadence, and milkingsPerDay is not in the herd view',
    );
    await expect(
      office.getByRole('radiogroup', { name: /cadence/i }),
    ).toBeVisible();
    await expect(office.getByText(/more mastitis risk/i)).toBeVisible();
  });

  test('A full tank blocks the session with a pickup/dump next step.', async ({
    page,
  }) => {
    const office = await dairy(page);
    test.fail(
      true,
      'gap: tank capacity is not in the UI - the engine silently clamps held units to tank capacity, so there is no block message and no pickup/dump next step',
    );
    await expect(
      office.getByText(/Arrange a pickup or dump milk/),
    ).toBeVisible();
  });

  test('The session summary reconciles litres, SCC, held cows and tank temperature.', async ({
    page,
  }) => {
    const office = await dairy(page);
    // The desk publishes only the herd-level counters today.
    await expect(office.getByText('Herds 0', { exact: true })).toBeVisible();
    await expect(office.getByText('Dumping 0', { exact: true })).toBeVisible();
    await expect(
      office.getByText('Cooler down 0', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no session summary receipt - SCC and dump share are herd readouts and no litres, held cows or tank temperature are reconciled',
    );
    await expect(
      office.getByRole('region', { name: 'Session summary card' }),
    ).toBeVisible();
  });

  test('Every session posts to the journal and the records log and can be inspected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: no milking session exists to post, so no session entry can be read back in the journal or records',
    );
    await expect(
      office.getByRole('region', { name: 'Milking records' }),
    ).toBeVisible();
  });

  test('A broken parlor shows downtime, repair options and never silently completes a milking.', async ({
    page,
  }) => {
    const office = await dairy(page);
    test.fail(
      true,
      'gap: the parlor is a generic machine - there is no broken-parlor state, downtime estimate or repair option on a parlor surface',
    );
    await expect(
      office.getByRole('region', { name: 'Parlor service' }),
    ).toBeVisible();
    await expect(office.getByText(/days down|ETA/i)).toBeVisible();
  });

  test('Retrying a failed session does not double-post milk or money.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: a failed batch is not rolled back for the player - no receipt carries the rolledBack flag, so a retry cannot be shown to avoid a double post',
    );
    await batchRollsBack(page);
  });

  test('No raw tool name, JSON or cow id appears on the card; cows are listed by name or tag and the operator is a named picker.', async ({
    page,
  }) => {
    const office = await dairy(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no milking card with a cow list or a named operator picker to inspect - the qualified-crew figure is a count, not a picker',
    );
    await expect(office.getByRole('region', { name: 'Cow queue' })).toBeVisible();
  });

  test('The cow set, cadence and operator are defaulted, and every disabled cow or milker states its reason.', async ({
    page,
  }) => {
    const office = await dairy(page);
    test.fail(
      true,
      'gap: no cow-selection table, cadence toggle or operator picker exists, so nothing is defaulted and no disabled option states a reason',
    );
    await expect(
      office.getByRole('region', { name: 'Cow selection table' }),
    ).toBeVisible();
  });

  test('The session preview shows expected litres (labelled an estimate), hours, mastitis risk and tank headroom before Start.', async ({
    page,
  }) => {
    const office = await dairy(page);
    test.fail(
      true,
      'gap: there is no session preview - the generic action dialog shows no litres estimate, operator hours, mastitis risk or tank headroom, and headroom is not projected at all',
    );
    await expect(
      office.getByRole('region', { name: 'Milking preview' }),
    ).toBeVisible();
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('A dump previews litres and money lost and requires confirmation.', async ({
    page,
  }) => {
    const office = await dairy(page);
    test.fail(
      true,
      'gap: no player dump verb exists - the engine grades and dumps automatically, and the desk shows only a dump share, never the litres or the money lost',
    );
    await expect(
      office.getByRole('region', { name: 'Dump confirmation card' }),
    ).toBeVisible();
  });

  test('The session ends in the summary receipt with a next-session action.', async ({
    page,
  }) => {
    const office = await dairy(page);
    test.fail(
      true,
      'gap: no session receipt with a next-session action is rendered',
    );
    await expect(
      office.getByRole('button', { name: /Start next session/ }),
    ).toBeVisible();
  });

  test('At 360 px the stalls and cow table have no horizontal overflow and axe is clean with the summary open.', async ({
    page,
  }) => {
    const office = await dairy(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the stall tiles and cow table do not exist, so only the empty Dairy desk can be measured',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: 'Session summary card' }),
    ).toBeVisible();
  });
});
