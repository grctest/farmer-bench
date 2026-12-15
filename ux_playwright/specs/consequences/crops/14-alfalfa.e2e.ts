import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Consequence audit: alfalfa - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk stand card (age, cuts,
 * quality), the cutting planner with its window, the windrow and rain card, the
 * bale-moisture card, the hay store with heating risk, and the forage buyer
 * gate.
 *
 * Analysis (Partially supported): alfalfa can be seeded, mown, raked, baled,
 * stored and sold, and the Equipment desk already shows a curing windrow with
 * moisture, quality, rain hits and a bale-window estimate, but there is no
 * stand card with age and cuts, no cut planner, no follower preview, and the
 * crop catalog labels the perennial stand "Annual".
 */
const prompt = loadPrompt('consequences/crops/14-alfalfa.md');

/** The farm office with the Crops desk open. */
async function cropsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each cut lot is graded independently and the stand visibly regrows.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Stand & replant')).toBeVisible();
    test.fail(
      true,
      'gap: the stand card renders no stand age, cut index or forage stage, so a cut cannot be shown as a regrowing cycle with an independent grade per lot.',
    );
    await expect(office.getByText(/regrow/i).first()).toBeVisible();
  });

  test('Bale moisture is shown against the safe band before storage.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: the bale decision lacks its bands - the 22% severe/combustion threshold is never shown and there is no bale-specific card on the Crops desk.',
    );
    await expect(office.getByText(/bale moisture/i)).toBeVisible();
    await expect(office.getByText(/safe band/i)).toBeVisible();
  });

  test('A sample or wet lot earns less at processor, feed mill and coop alike.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: the buyer gate has no alfalfa grade rows (US No. 1/No. 2/sample), moisture discount or identity-preserved programme, so no outlet comparison exists.',
    );
    await expect(office.getByText(/processor/i).first()).toBeVisible();
    await expect(office.getByText(/feed mill/i).first()).toBeVisible();
    await expect(office.getByText(/coop/i).first()).toBeVisible();
  });

  test('Stand age, thinning and missed cuts survive the year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: stand age is engine-persisted but no stand summary survives on screen, and no thinning or missed-cut carry line exists.',
    );
    await expect(office.getByText(/stand age/i)).toBeVisible();
  });

  test('Terminate-and-rotate is charged once and passes the rotation credit exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: the follower preview is absent - the rotation hint reduces the +2% quality credit to a generic legume note and the ledger is not published.',
    );
    await expect(office.getByText(/rotation credit/i)).toBeVisible();
  });

  test('Bale moisture is bounded, unit-labelled, defaults to 15% and cannot pass storage above the severe band.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: there is no bale-moisture input on the desk; the target is engine-owned, and storage is not blocked above the 22% severe band.',
    );
    const input = office.getByRole('spinbutton', { name: /bale moisture/i });
    await expect(input).toBeVisible();
    await expect(input).toHaveAttribute('max', '22');
  });

  test('The bale dialog closes on Escape and returns focus to the bale card with the draft intact.', async ({
    page,
  }) => {
    await startFarm(page);
    const opener = page.locator('button[data-game-action="harvest"]').first();
    await opener.focus();
    await opener.press('Enter');
    const action = page.getByRole('dialog').last();
    await expect(action).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(action).toBeHidden();
    await expect(opener).toBeFocused();
    test.fail(
      true,
      'gap: the action dialog does return focus on Escape, but there is no bale dialog or bale card with a moisture draft to keep.',
    );
    await expect(
      page.getByRole('spinbutton', { name: /bale moisture/i }),
    ).toBeVisible();
  });

  test('A missing moisture reading blocks storage and reads "unavailable", never 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: no bale card reads moisture at all, so a missing reading can neither block storage nor say "unavailable".',
    );
    await expect(office.getByText(/moisture unavailable/i)).toBeVisible();
  });

  test('The cut receipt shows tonnes, grade and moisture before the next cut is offered.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.locator('button[data-game-action="harvest"]').first().click();
    const action = page.getByRole('dialog').last();
    await expect(
      action.getByRole('heading', { name: 'Harvest a field' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the harvest dialog is a generic tool form - no cut receipt with tonnes, grade and moisture exists.',
    );
    await expect(action.getByText(/tonnes/i)).toBeVisible();
    await expect(action.getByText(/grade/i).first()).toBeVisible();
  });

  test('The hay store at 360 px has no horizontal overflow and no serious or critical axe violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropsDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no hay-store card or dialog with bale lots, heating risk and days stored to render.',
    );
    await expect(page.getByRole('region', { name: /hay store/i })).toBeVisible();
  });
});
