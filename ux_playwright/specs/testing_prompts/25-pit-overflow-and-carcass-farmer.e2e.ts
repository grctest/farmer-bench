import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openSession,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Pit-overflow and carcass farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Waste hub (pit card and carcass card), Haul
 * dialog, Predation risk card on the barn, Night recap, Farm board warning and
 * the Journal.
 *
 * Analysis (Partially supported): Partially supported - the Manure desk
 * already shows each store's fill gauge, kilograms against capacity, a
 * days-to-full estimate, the spill fine, freeboard, the mass strip and waste
 * duties with penalty history, but carcasses, pathogen compounding and
 * carcass-driven predation have no card or projection at all, the haul is a
 * generic tool form with no mass-before/after deal row, and the Night recap
 * carries no overflow, disposal or predation line.
 *
 * Results (prompt_results/testing-readiness/pit-overflow-and-carcass-farmer):
 * source-only audit, runtime not re-probed; accrual, mass conservation,
 * predation coupling and once-per-episode overflow PASS; findings F1 high
 * (disposal compounding posts once per death movement), F2/F6 medium,
 * F3/F4/F7 low, F5 info.
 */
const prompt = loadPrompt('testing_prompts/25-pit-overflow-and-carcass-farmer.md');

/**
 * A farm with one small stockpile registered through the same tool the desk
 * calls, so the pit card has a real store to read.
 */
async function onStockpileFarm(
  page: Page,
  body: () => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request);
  try {
    const result = await submitTurn(page.request, sessionId, [
      {
        name: 'manage_manure',
        args: {
          action: 'register',
          facilityId: 'UX-PILE',
          kind: 'stockpile',
          capacityKg: 50000,
        },
      },
    ]);
    expect(result.ok, 'the stockpile registers').toBe(true);
    await openSession(page, sessionId);
    await body();
  } finally {
    await stopSession(page.request, sessionId).catch(() => undefined);
  }
}

/** The farm office with the Manure desk open. */
async function manureDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Manure');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Daily manure mass accrues from real herd state and fills storage on Night.', async ({
    page,
  }) => {
    await onStockpileFarm(page, async () => {
      const office = await manureDesk(page);
      // The pit card reads the engine's live level against capacity.
      await expect(
        office.getByText(/[\d,]+ \/ 50,000 kg · \d+%/),
      ).toBeVisible();
      await expect(
        office.getByText(/Full in [\d,]+ days \(estimate\)/),
      ).toBeVisible();
      test.fail(
        true,
        'gap: the Night advance is not itemized - the recap carries no storage line, so the player cannot see the daily mass arrive (the engine accrual itself is real: Night fill uses the herd-pool delta, not the per-head estimate)',
      );
      await expect(office.getByText(/each Night|per Night/i).first()).toBeVisible();
    });
  });

  test('Crossing capacity posts exactly one overflow charge per trigger.', async ({
    page,
  }) => {
    await onStockpileFarm(page, async () => {
      const office = await manureDesk(page);
      // The spill fine is published per store.
      await expect(office.getByText(/fine if it spills/)).toBeVisible();
      test.fail(
        true,
        'gap: the fine is a static number - no trigger marker, per-trigger count or posted-charge line lets the player tell one overflow from five (the engine does charge once per full episode and suppresses later nights until the level drops to 90%, F5 info)',
      );
      await expect(
        office.getByText(/once per trigger|posted \d+ time/i).first(),
      ).toBeVisible();
    });
  });

  test('A haul conserves mass - no double debit and no mint.', async ({
    page,
  }) => {
    await onStockpileFarm(page, async () => {
      const office = await manureDesk(page);
      await office.getByRole('tab', { name: 'Land return' }).click();
      // The mass ledger is the audit trail the player can reconcile.
      await expect(office.getByText('Mass strip')).toBeVisible();
      await expect(office.getByText('Hauled out')).toBeVisible();
      test.fail(
        true,
        'gap: the haul form shows no mass before or after, so a debit cannot be checked against what left the pit; the engine itself conserves mass (one ledger counter per draw kind, conservation identity spanning them all)',
      );
      await expect(office.getByText(/mass before/i).first()).toBeVisible();
    });
  });

  test('A haul conserves mass - no double debit and no mint. - results: refusals leave the store unchanged', async ({
    page,
  }) => {
    await onStockpileFarm(page, async () => {
      await manureDesk(page);
      const sessionId = new URL(page.url()).searchParams.get('session');
      expect(sessionId, 'the farm page is bound to a session').not.toBeNull();
      const request = page.request;
      // Results layer (mass-conservation.md): a haul larger than the level is
      // refused with INSUFFICIENT_INVENTORY and the facility is unchanged.
      const refused = await submitTurn(request, sessionId as string, [
        {
          name: 'manage_manure',
          args: { action: 'haul', facilityId: 'UX-PILE', kg: 1000, distanceKm: 1 },
        },
      ]);
      expect(refused.ok, 'a haul past the level is refused').toBe(false);
      expect(refused.code).toBe('INSUFFICIENT_INVENTORY');
      const status = await submitTurn(request, sessionId as string, [
        { name: 'manage_manure', args: { action: 'status' } },
      ]);
      expect(status.ok, `status answers: ${status.code}`).toBe(true);
      const facilities =
        (status.results[0]?.details as {
          facilities?: readonly { id: string; levelKg: number }[];
        } | undefined)?.facilities ?? [];
      expect(
        facilities.find((facility) => facility.id === 'UX-PILE')?.levelKg,
        'the refused haul debited nothing',
      ).toBe(0);
      // The registration path keeps its documented codes.
      const duplicate = await submitTurn(request, sessionId as string, [
        {
          name: 'manage_manure',
          args: {
            action: 'register',
            facilityId: 'UX-PILE',
            kind: 'stockpile',
            capacityKg: 50000,
          },
        },
      ]);
      expect(duplicate.code).toBe('ALREADY_CONTAINED');
      const invalid = await submitTurn(request, sessionId as string, [
        {
          name: 'manage_manure',
          args: {
            action: 'register',
            facilityId: 'UX-ZERO',
            kind: 'pit',
            capacityKg: 0,
          },
        },
      ]);
      expect(invalid.code).toBe('VALIDATION_ERROR');
    });
  });

  test('Disposal cost and pathogen load compound per missed deadline.', async ({
    page,
  }) => {
    await onStockpileFarm(page, async () => {
      const office = await manureDesk(page);
      await expect(office.getByText('Manure desk')).toBeVisible();
      test.fail(
        true,
        'gap: F1 (high) - no carcass record, card or field exists, the waste board only filters duties whose text mentions dead stock, and ManureDeskView has no carcass, pathogen or disposal fields; the settlement key DISP-<herdId>-<movementId> has no day or daysLate component, so a carcass left out for several nights is charged only at its first late night and the geometric growth never compounds (and F6 follows the newest death, masking an older overdue one)',
      );
      await expect(office.getByText(/pathogen load/i).first()).toBeVisible();
    });
  });

  test('Uncollected carcasses raise the predation multiplier rather than vanishing.', async ({
    page,
  }) => {
    await onStockpileFarm(page, async () => {
      await openOffice(page, 'Animals');
      const office = page.getByRole('dialog', { name: 'Farm office' });
      await expect(office.getByText('Herd board')).toBeVisible();
      test.fail(
        true,
        'gap: the herd protection panel shows a predation band but nothing ties it to dead stock - there is no predation risk card naming uncollected carcasses as its cause (the engine coupling is intact: uncollected carcasses raise both raid attractance and the disease-introduction multiplier; F7 notes attractance caps at five carcasses while the introduction term does not)',
      );
      await expect(
        office.getByText(/from uncollected carcasses/i),
      ).toBeVisible();
    });
  });

  test('The player is warned before the overflow, not only after.', async ({
    page,
  }) => {
    await onStockpileFarm(page, async () => {
      const office = await manureDesk(page);
      // The card warns with a days-to-full estimate and the spill fine.
      await expect(
        office.getByText(/Full in [\d,]+ days \(estimate\)/),
      ).toBeVisible();
      await expect(office.getByText(/fine if it spills/)).toBeVisible();
      test.fail(
        true,
        'gap: F2 (medium) - the alert banner only fires at 90% fill or seven days from full, there is no early pit-card warning at eighty percent and no "Pit near full" farm-board warning; manureAlerts already computes the 80%/7-day freeboard alerts but buildObservation never folds them in, so only the after-the-fact MANURE_OVERFLOW notice reaches the player',
      );
      await expect(office.getByText(/Pit near full/i).first()).toBeVisible();
    });
  });

  test('No raw tool name, facility id or JSON appears on the pit card, carcass card or haul dialog; ids live only in a hover title when they disambiguate.', async ({
    page,
  }) => {
    await onStockpileFarm(page, async () => {
      const office = await manureDesk(page);
      await plainLanguage(page);
      await expect(office.getByText('Manure desk')).toBeVisible();
      test.fail(
        true,
        'gap: the pit card prints the facility id in mono beside the label instead of keeping it in a hover title',
      );
      await expect(office.getByText('UX-PILE', { exact: true })).toHaveCount(0);
    });
  });

  test("The haul amount is bounded by the pit's kilograms, unit-labelled in tonnes, and defaults to the overflow volume; the destination is a picker, not free text.", async ({
    page,
  }) => {
    await onStockpileFarm(page, async () => {
      const office = await manureDesk(page);
      await office.getByRole('button', { name: 'Haul', exact: true }).first().click();
      const action = page
        .getByRole('dialog')
        .filter({ has: page.getByRole('button', { name: 'Review' }) });
      await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
      test.fail(
        true,
        'gap: manage_manure has no curated field spec - the haul is a generic form with no tonne field bounded by the pit kilograms, no overflow default and no destination picker with remaining intake',
      );
      await expect(action.getByText(/overflow volume/i).first()).toBeVisible();
    });
  });

  test('The deal row (mass before, moved, after, charge, cash after) is visible before Haul is confirmed, and the haul ends in a receipt.', async ({
    page,
  }) => {
    await onStockpileFarm(page, async () => {
      const office = await manureDesk(page);
      await office.getByRole('button', { name: 'Haul', exact: true }).first().click();
      const action = page
        .getByRole('dialog')
        .filter({ has: page.getByRole('button', { name: 'Review' }) });
      // The generic preview step does exist before confirm.
      await action.getByRole('button', { name: 'Review' }).click();
      await expect(
        action.getByRole('button', { name: /^(Do it|Run check)$/ }),
      ).toBeVisible();
      test.fail(
        true,
        'gap: the generic preview is whatever summary the tool returns - there is no deal row with mass before, moved, after, haul charge and cash after',
      );
      await expect(action.getByText(/cash after/i).first()).toBeVisible();
    });
  });

  test('The haul dialog renders at 360 px without horizontal overflow, passes axe with no serious or critical violations, and Escape returns focus to the pit card.', async ({
    page,
  }) => {
    await onStockpileFarm(page, async () => {
      const office = await manureDesk(page);
      await expect(office.getByText(/fine if it spills/)).toBeVisible();
      await axeClean(page, { dialog: true });
      await noOverflow360(page, { dialog: true });
      test.fail(
        true,
        'gap: there is no haul dialog with a deal row to measure, and focus return to the pit card after Escape is not guaranteed by the generic form',
      );
      await expect(
        page.getByRole('dialog', { name: /Haul manure/i }),
      ).toBeVisible();
    });
  });

  test('A test names the behaviour: an over-max haul is clamped with a visible notice, and a pending charge is never displayed as zero.', async ({
    page,
  }) => {
    await onStockpileFarm(page, async () => {
      const office = await manureDesk(page);
      await expect(office.getByText(/fine if it spills/)).toBeVisible();
      test.fail(
        true,
        'gap: there is no clamp notice and no "not yet posted" vocabulary - daysToFull is a required number, so a pending charge has no non-zero state to render; F3/F4 (low) also leave non-finite facility fields and a ledger-less storage unchecked',
      );
      await expect(office.getByText(/not yet posted/i).first()).toBeVisible();
    });
  });
});
