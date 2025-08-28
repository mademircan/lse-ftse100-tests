import { Page } from '@playwright/test';


export async function acceptCookies(page: Page) {
  const accept = page.locator('#onetrust-accept-btn-handler');
  await accept.isVisible()
  await accept.click()
}



