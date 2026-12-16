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
 *
 * Results (prompt_results/consequences/crops/14-alfalfa): overall Partially
 * functional; gates 1-2, 5 and 8-9 supported (6-7 with caveats; 3-4 partial; 10
 * partially supported); findings 2 medium, 2 low - the late-seeding penalty
 * compares a run day to a Jan-based day (AL-1), the stand-age factor is applied
 * twice at harvest (AL-2) and cutting pressure never thins the stand (AL-4).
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
      'gap: AL-2 and Gate 3 (supported for bounds; partial for stand-age accounting) - the stand card renders no stand age, cut index or forage stage, so a cut cannot be shown as a regrowing cycle with an independent grade per lot, and the stand-age factor is applied twice at harvest.',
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
      'gap: the bale decision lacks its bands - the 22% severe/combustion threshold is never shown and there is no bale-specific card on the Crops desk; the catalog publishes 14-16% ideal, 15-18% safe and 22% severe while the gauge targets 18%.',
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
      'gap: Gate 8 (supported) consumes the same grade and moisture truth in the engine, but the buyer gate has no alfalfa grade rows (US No. 1/No. 2/sample), moisture discount or identity-preserved programme, so no outlet comparison exists.',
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
      'gap: AL-1/AL-3 and Gate 5 (supported, the central multi-year test) - stand age is engine-persisted but no stand summary survives on screen, no thinning or missed-cut carry line exists, and the late-seeding penalty compares a run day to a Jan-based day.',
    );
    await expect(office.getByText(/stand age/i)).toBeVisible();
    // The published stand-age floor is 0.65.
    await expect(office.getByText(/0\.65/).first()).toBeVisible();
  });

  test('Terminate-and-rotate is charged once and passes the rotation credit exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: Gate 4 (supported for the follower rotation credit; partial for stand decline) - the follower preview is absent: the rotation hint reduces the +2% quality credit to a generic legume note, the ledger is not published, and AL-4 means cutting pressure never thins the stand.',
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
      'gap: there is no bale-moisture input on the desk; the target is engine-owned (forage.ts), and storage is not blocked above the 22% severe band.',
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
