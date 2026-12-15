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
 * Pivot without breaking the farm - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Farm plan panel (recorded plan,
 * coverage, superseded versions), the Enterprises strip, the Shop purchase
 * dialogs, and the pivot journal recap.
 *
 * Analysis (Partially supported): the Farm plan panel now exists in the
 * Finance desk with an empty state, a version chip, intent rows, an acreage
 * table and record/variance buttons, but the pivot itself is not surfaced:
 * there is no stale-coverage warning or Update plan chip, no pivot recap, no
 * version list or compare/restore, and the variance answer is only the generic
 * receipt; the update form edits three money intents, not an enterprise
 * checklist.
 */
const prompt = loadPrompt('extra-prompts/interaction/08-multi-enterprise-pivot-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each pivot purchase (livestock, bees, machinery, land) activates its enterprise only through a real shop action and appears on the Farm board.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Shop', exact: true }).click();
    const shop = page.getByRole('dialog', { name: 'Farm shop' });
    await expect(shop).toBeVisible();
    // The real purchase paths exist as shop tabs...
    await expect(shop.getByRole('button', { name: 'animals', exact: true })).toBeVisible();
    await expect(shop.getByRole('button', { name: 'equipment', exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: purchases settle, but no pivot recap or activation marker appears and the Farm plan card never lists the newly activated enterprises',
    );
    await expect(shop.getByText(/pivot recap/i)).toBeVisible();
  });

  test('A recorded plan is never silently invalidated; after a pivot the player sees a stale warning and an explicit update action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Farm plan').first()).toBeVisible();
    // The empty state already names the pivot and the update path in words.
    await expect(
      office.getByText(/Record one to guide the season and update it when you pivot/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Farm plan card shows the filed plan and a record/amend button, but no stale-coverage warning and no Update plan chip that persists after a purchase',
    );
    await expect(office.getByText(/plan needs updating|stale plan|plan.*stale/i)).toBeVisible();
  });

  test('A revised same-year plan supersedes the old one as the baseline while the old version stays inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Farm plan').first()).toBeVisible();
    test.fail(
      true,
      'gap: the card can print "Revision N · supersedes X" but keeps no version list, so the old plan is neither inspectable nor restorable',
    );
    await expect(office.getByText(/version history|previous versions/i)).toBeVisible();
  });

  test('The pivot recap states that the season length and phase structure are unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Farm plan').first()).toBeVisible();
    test.fail(
      true,
      'gap: no pivot recap exists; nothing states that the season length and the four phases are unchanged by a purchase',
    );
    await expect(office.getByText(/same \d+ days|season still runs/i)).toBeVisible();
  });

  test('Incomplete enterprise setup is surfaced as a plain checklist, never as a working enterprise card.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Shop', exact: true }).click();
    const shop = page.getByRole('dialog', { name: 'Farm shop' });
    await shop.getByRole('button', { name: 'animals', exact: true }).click();
    // The shop names the housing a species needs...
    await expect(
      shop.getByText(/Species, head count, housing, and cost preview/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no setup checklist for an incomplete enterprise (pen, hive site, delivery), and no card distinguishes incomplete from working',
    );
    await expect(shop.getByText(/needs a (pen|hive site)/i)).toBeVisible();
  });

  test('The purchase dialog shows price with unit, cash after, the domain delta and the plan consequence (and changed acreage for land) before confirm, and ends in an in-dialog receipt with the plan status.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Shop', exact: true }).click();
    const shop = page.getByRole('dialog', { name: 'Farm shop' });
    await expect(shop).toBeVisible();
    // Price and delivery are stated up front today.
    await expect(shop.getByText(/orders arrive next morning/)).toBeVisible();
    test.fail(
      true,
      'gap: the shop shows price, delivery and cash after, but no domain delta, no plan consequence and no in-dialog receipt with a plan status',
    );
    await expect(shop.getByText(/plan needs updating/i)).toBeVisible();
  });

  test('Head counts and parcels are bounded pickers fed from served lists; no purchase requires a typed id.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Shop', exact: true }).click();
    const shop = page.getByRole('dialog', { name: 'Farm shop' });
    await shop.getByRole('button', { name: 'animals', exact: true }).click();
    await expect(
      shop.getByText(/Species, head count, housing, and cost preview/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the shop has no land tab and no parcel picker; species and equipment are served lists but the purchase form is not shown as bounded pickers here',
    );
    await expect(shop.getByLabel(/parcel/i)).toBeVisible();
  });

  test('At 360 px the version compare stacks with no overflow, targets are 44 px, and axe is clean for serious/critical issues with the dialogs open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Farm plan').first()).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no version compare to stack, and 44 px targets are not enforced',
    );
    await expect(office.getByText(/old version|new version/i)).toBeVisible();
  });

  test('A test names the pivot: buying one enterprise leaves the plan stale, updating supersedes it, and the old version stays inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Farm plan').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no pivot-to-plan flow to drive; the plan card cannot show a stale state or a superseded version',
    );
    await expect(office.getByText(/superseded/i)).toBeVisible();
  });
});
