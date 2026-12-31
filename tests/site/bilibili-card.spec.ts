import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/**
 * 首页 B 站实时名片回归。
 * 公共资料接口全部用 route mock，避免外部接口波动影响断言与 CI。
 */
const INFO_URL =
	"https://bili-info-card.vercel.app/api/bilibili/user/384790552";
const PROXY_URL =
	"https://bili-proxy.vercel.app/api?mid=384790552&section=profile";

const INFO_MOCK = {
	profile: {
		uid: "384790552",
		name: "无名人ASW·Live",
		avatar: "https://i1.hdslb.com/bfs/face/bilibili-card-test.jpg",
		signature: "实时签名测试",
		level: 5,
		following: 567,
		followers: 1234,
		likes: 8901,
		fetchedAt: "2026-12-31T05:00:00.000Z",
		cached: false,
	},
};

const PROXY_MOCK = {
	success: true,
	uid: "384790552",
	generated_at: "2026-12-31T05:00:00.000Z",
	user: {
		name: "无名人ASW·Fallback",
		face: "https://i1.hdslb.com/bfs/face/bilibili-card-fallback.jpg",
		fans: 4321,
		attention: 876,
	},
	sections: {
		profile: {
			ok: true,
			data: {
				profile: {
					mid: "384790552",
					name: "无名人ASW·Fallback",
					avatar: "https://i1.hdslb.com/bfs/face/bilibili-card-fallback.jpg",
					sign: "备用接口签名",
					level: 6,
				},
				statistics: {
					following: 876,
					followers: 4321,
					likes: null,
				},
			},
		},
	},
};

function jsonResponse(body: unknown) {
	return {
		status: 200,
		headers: {
			"access-control-allow-origin": "*",
			"content-type": "application/json",
		},
		body: JSON.stringify(body),
	};
}

function errorResponse() {
	return {
		status: 503,
		headers: {
			"access-control-allow-origin": "*",
			"content-type": "application/json",
		},
		body: JSON.stringify({ error: "unavailable" }),
	};
}

async function mockAvatarImages(page: Page): Promise<void> {
	await page.route("https://i1.hdslb.com/**", (route) =>
		route.fulfill({
			path: "public/images/bilibili-avatar.webp",
			contentType: "image/webp",
		}),
	);
}

test.describe("Bilibili live profile card", () => {
	test.beforeEach(async ({ page }) => {
		await mockAvatarImages(page);
	});

	test("refreshes the snapshot with primary API data", async ({ page }) => {
		let proxyRequests = 0;
		await page.route(INFO_URL, (route) =>
			route.fulfill(jsonResponse(INFO_MOCK)),
		);
		await page.route(PROXY_URL, (route) => {
			proxyRequests += 1;
			return route.fulfill(jsonResponse(PROXY_MOCK));
		});

		await page.goto("/");
		const card = page.locator("[data-bilibili-card]");
		await expect(card).toHaveAttribute("data-bilibili-state", "live");
		await expect(card.locator("[data-bili-status-text]")).toHaveText("实时");
		await expect(card.locator("[data-bili-name]")).toHaveText("无名人ASW·Live");
		await expect(card.locator("[data-bili-level]")).toHaveText("LV5");
		await expect(card.locator("[data-bili-sign]")).toHaveText("实时签名测试");
		await expect(card.locator("[data-bili-fans]")).toHaveText("1234");
		await expect(card.locator("[data-bili-following]")).toHaveText("567");
		await expect(card.locator("[data-bili-likes]")).toHaveText("8901");
		await expect(card.locator("[data-bili-likes-stat]")).toBeVisible();
		expect(proxyRequests).toBe(0);

		const avatar = card.locator("[data-bili-avatar]");
		await expect(avatar).toHaveAttribute("src", INFO_MOCK.profile.avatar);
		await expect(avatar).toHaveAttribute("alt", "无名人ASW·Live 的 B 站头像");
		await expect
			.poll(() =>
				avatar.evaluate((image: HTMLImageElement) => image.naturalWidth),
			)
			.toBeGreaterThan(0);
		await expect(card.locator(".bili-card__link")).toHaveAttribute(
			"href",
			"https://space.bilibili.com/384790552",
		);
	});

	test("falls back to the proxy API when the primary endpoint fails", async ({
		page,
	}) => {
		let infoRequests = 0;
		let proxyRequests = 0;
		await page.route(INFO_URL, (route) => {
			infoRequests += 1;
			return route.fulfill(errorResponse());
		});
		await page.route(PROXY_URL, (route) => {
			proxyRequests += 1;
			return route.fulfill(jsonResponse(PROXY_MOCK));
		});

		await page.goto("/");
		const card = page.locator("[data-bilibili-card]");
		await expect(card).toHaveAttribute("data-bilibili-state", "live");
		await expect(card.locator("[data-bili-status-text]")).toHaveText("实时");
		await expect(card.locator("[data-bili-name]")).toHaveText(
			"无名人ASW·Fallback",
		);
		await expect(card.locator("[data-bili-sign]")).toHaveText("备用接口签名");
		await expect(card.locator("[data-bili-level]")).toHaveText("LV6");
		await expect(card.locator("[data-bili-fans]")).toHaveText("4321");
		await expect(card.locator("[data-bili-following]")).toHaveText("876");
		await expect(card.locator("[data-bili-likes-stat]")).toBeHidden();
		expect(infoRequests).toBe(1);
		expect(proxyRequests).toBe(1);
	});

	test("keeps the snapshot and reports fallback when both endpoints fail", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (error) => errors.push(String(error)));
		page.on("console", (message) => {
			// Chromium logs a generic resource error for the mocked 503 responses;
			// that is the expected network failure, not an application error.
			if (
				message.type() === "error" &&
				!message.text().includes("Failed to load resource")
			) {
				errors.push(message.text());
			}
		});
		await page.route(INFO_URL, (route) => route.fulfill(errorResponse()));
		await page.route(PROXY_URL, (route) => route.fulfill(errorResponse()));

		await page.goto("/");
		const card = page.locator("[data-bilibili-card]");
		await expect(card).toHaveAttribute("data-bilibili-state", "fallback");
		await expect(card.locator("[data-bili-status-text]")).toHaveText(
			"资料快照",
		);
		await expect(card.locator("[data-bili-status]")).toHaveAttribute(
			"title",
			"当前显示上次保存的资料快照",
		);
		await expect(card.locator("[data-bili-name]")).toHaveText("无名人ASW");
		await expect(card.locator("[data-bili-fans]")).toHaveText("819");
		await expect(card.locator("[data-bili-following]")).toHaveText("1643");
		await expect(card.locator("[data-bili-likes]")).toHaveText("2.7万");
		await expect(card.locator("[data-bili-avatar]")).toHaveAttribute(
			"src",
			"/images/bilibili-avatar.webp",
		);
		expect(errors).toEqual([]);
	});

	test("hydrates the card when arriving home through Swup", async ({
		page,
	}) => {
		let infoRequests = 0;
		await page.route(INFO_URL, (route) => {
			infoRequests += 1;
			return route.fulfill(jsonResponse(INFO_MOCK));
		});
		await page.route(PROXY_URL, (route) => route.fulfill(errorResponse()));

		await page.goto("/projects/");
		await expect(page.locator("[data-bilibili-card]")).toHaveCount(0);
		await page.locator('a[data-nav-key="home"]').first().click();
		const card = page.locator("[data-bilibili-card]");
		await expect(card).toHaveCount(1);
		await expect(page.locator("#swup-container")).toHaveAttribute(
			"data-current-page",
			"home",
		);
		await expect(card).toHaveAttribute("data-bilibili-state", "live");
		await expect(card.locator("[data-bili-fans]")).toHaveText("1234");
		expect(infoRequests).toBe(1);
	});

	test("falls back to the local avatar when the Bilibili CDN image fails", async ({
		page,
	}) => {
		await page.unroute("https://i1.hdslb.com/**");
		await page.route("https://i1.hdslb.com/**", (route) =>
			route.fulfill({ status: 404, body: "not found" }),
		);
		await page.route(INFO_URL, (route) =>
			route.fulfill(jsonResponse(INFO_MOCK)),
		);
		await page.route(PROXY_URL, (route) => route.fulfill(errorResponse()));

		await page.goto("/");
		const card = page.locator("[data-bilibili-card]");
		await expect(card).toHaveAttribute("data-bilibili-state", "live");
		const avatar = card.locator("[data-bili-avatar]");
		await expect(avatar).toHaveAttribute("src", "/images/bilibili-avatar.webp");
		await expect
			.poll(() =>
				avatar.evaluate((image: HTMLImageElement) => image.naturalWidth),
			)
			.toBeGreaterThan(0);
	});

	test("has no axe violations in the live state", async ({ page }) => {
		await page.route(INFO_URL, (route) =>
			route.fulfill(jsonResponse(INFO_MOCK)),
		);
		await page.route(PROXY_URL, (route) => route.fulfill(errorResponse()));
		await page.goto("/");
		const card = page.locator("[data-bilibili-card]");
		await expect(card).toHaveAttribute("data-bilibili-state", "live");
		const results = await new AxeBuilder({ page })
			.include("[data-bilibili-card]")
			.analyze();
		expect(
			results.violations.map((violation) => ({
				id: violation.id,
				nodes: violation.nodes.map((node) => node.target.join(" ")),
			})),
		).toEqual([]);
	});
});

test.describe("Bilibili live profile card without JavaScript", () => {
	test.use({ javaScriptEnabled: false });

	test("renders the complete snapshot without client requests", async ({
		page,
	}) => {
		let requests = 0;
		await page.route("https://bili-info-card.vercel.app/**", (route) => {
			requests += 1;
			return route.fulfill(errorResponse());
		});
		await page.route("https://bili-proxy.vercel.app/**", (route) => {
			requests += 1;
			return route.fulfill(errorResponse());
		});

		await page.goto("/");
		const card = page.locator("[data-bilibili-card]");
		await expect(card).toHaveAttribute("data-bilibili-state", "idle");
		await expect(card.locator("[data-bili-status-text]")).toHaveText(
			"资料快照",
		);
		await expect(card.locator("[data-bili-name]")).toHaveText("无名人ASW");
		await expect(card.locator("[data-bili-level]")).toHaveText("LV6");
		await expect(card.locator("[data-bili-fans]")).toHaveText("819");
		await expect(card.locator("[data-bili-following]")).toHaveText("1643");
		await expect(card.locator("[data-bili-likes]")).toHaveText("2.7万");
		await expect(card.locator("[data-bili-avatar]")).toHaveAttribute(
			"src",
			"/images/bilibili-avatar.webp",
		);
		expect(requests).toBe(0);
	});
});
