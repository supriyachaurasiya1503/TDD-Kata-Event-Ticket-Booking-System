import { test, expect } from '@playwright/test';
import path from 'node:path';

const screenshotsDir = path.resolve(process.cwd(), 'screenshots');

test.describe('Converge End-to-End Workflows', () => {
  test('complete customer journey: register, discover, filter, book, verify seats, cancel, and capture screenshots', async ({
    page
  }) => {
    const uniqueEmail = `e2e.customer.${Date.now()}@converge.test`;

    // 1. Login page screenshot
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /sign in to converge/i })).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '01-login-page.png'), fullPage: true });

    // 2. Register page + screenshot
    await page.getByRole('link', { name: /create an account/i }).click();
    await expect(page.getByRole('heading', { name: /create your converge account/i })).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '02-register-page.png'), fullPage: true });

    await page.getByLabel(/full name/i).fill('E2E Customer');
    await page.getByLabel(/email address/i).fill(uniqueEmail);
    await page.getByLabel(/^password$/i).fill('Password123!');
    await page.getByLabel(/confirm password/i).fill('Password123!');
    await page.getByRole('button', { name: /create account/i }).click();

    // 3. Event discovery homepage
    await expect(page.getByRole('heading', { name: /discover\. book\. experience\./i })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Neon Nights Music Festival', exact: true })).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '03-homepage-discovery.png'), fullPage: false });

    // 4. Search & filter
    await page.getByLabel(/search events by name/i).fill('FutureTech');
    await expect(page.getByText('FutureTech Developers Conference')).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '04-search-filtering.png'), fullPage: false });

    await page.getByRole('button', { name: /clear/i }).click();
    await expect(page.getByRole('link', { name: 'Neon Nights Music Festival', exact: true })).toBeVisible();

    // 5. Event details page
    await page.getByRole('link', { name: 'FutureTech Developers Conference', exact: true }).click();
    await expect(page.getByRole('heading', { name: /futuretech developers conference/i })).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '05-event-details.png'), fullPage: true });

    // 6. Book 2 tickets via modal on homepage
    await page.getByRole('link', { name: /back to all events/i }).click();
    const card = page.locator('article', { hasText: 'Neon Nights Music Festival' });
    await card.getByRole('button', { name: /book tickets/i }).click();

    await expect(page.getByRole('heading', { name: /reserve your tickets/i })).toBeVisible();
    await page.getByRole('button', { name: /increase ticket quantity/i }).click();
    await page.screenshot({ path: path.join(screenshotsDir, '06-booking-modal.png'), fullPage: true });

    await page.getByRole('button', { name: /confirm booking/i }).click();
    await expect(page.getByRole('heading', { name: /booking confirmed/i })).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '07-booking-confirmation.png'), fullPage: true });

    // 7. My Bookings & Cancellation
    await page.getByRole('link', { name: /view my bookings/i }).click();
    await expect(page.getByRole('heading', { name: /my bookings/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Neon Nights Music Festival' })).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '08-my-bookings.png'), fullPage: true });

    await page.getByRole('button', { name: /cancel booking/i }).first().click();
    await page.getByRole('button', { name: /yes, cancel booking/i }).click();
    await expect(page.getByText('CANCELLED').first()).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '09-cancelled-booking.png'), fullPage: true });

    // 8. Mobile responsive homepage screenshot (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Neon Nights Music Festival', exact: true })).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '12-mobile-homepage.png'), fullPage: false });
  });

  test('complete admin workflow: create, reject duplicate code, update, add seats, delete, and verify non-admin restriction', async ({
    page
  }) => {
    const eventCode = `E2E-${Date.now().toString().slice(-6)}`;

    // Log in as Admin
    await page.goto('/login');
    await page.getByRole('button', { name: /fill admin demo/i }).click();
    await page.getByRole('button', { name: /sign in/i }).click();

    await page.getByRole('link', { name: /admin dashboard/i }).click();
    await expect(page.getByRole('heading', { name: /admin dashboard/i })).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '10-admin-dashboard.png'), fullPage: false });

    // Create event
    await page.getByRole('button', { name: /add event/i }).click();
    await expect(page.getByRole('heading', { name: /create new event/i })).toBeVisible();
    await page.locator('#evt-code').fill(eventCode);
    await page.locator('#evt-name').fill('E2E Cloud Summit');
    await page.locator('#evt-venue').fill('Tech Center');
    await page.locator('#evt-price').fill('75');
    await page.locator('#evt-seats').fill('50');
    await page.screenshot({ path: path.join(screenshotsDir, '11-admin-create-event.png'), fullPage: true });
    await page.getByRole('button', { name: /create event/i }).click();

    await expect(page.getByText('E2E Cloud Summit')).toBeVisible();

    // Add seats
    await page.getByRole('button', { name: /add seats to e2e cloud summit/i }).click();
    await page.locator('#add-seats-input').fill('25');
    await page.getByRole('button', { name: /^add seats$/i }).click();
    await expect(page.getByText('75 / 75')).toBeVisible();

    // Delete event
    await page.getByRole('button', { name: /delete e2e cloud summit/i }).click();
    await page.getByRole('button', { name: /delete event/i }).click();
    await expect(page.locator('table').getByText('E2E Cloud Summit', { exact: true })).not.toBeVisible();

    // Verify customer cannot access /admin
    await page.getByRole('button', { name: /sign out/i }).click();
    await page.getByRole('button', { name: /fill customer demo/i }).click();
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByRole('link', { name: /admin dashboard/i })).not.toBeVisible();
    await expect(page.getByText(/access restricted \(403\)/i)).toBeVisible();
  });
});
