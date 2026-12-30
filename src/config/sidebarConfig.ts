import type { SidebarConfig } from "@/types/sidebarConfig";
import { withUserConfig } from "../utils/config-overlay.ts";

/**
 * 侧栏编排：左主栏放资料 / 公告 / 分类 / 标签，右副栏放统计 / 日历 / 目录。
 * 宽屏（≥1280px）三列展示，窄屏自动退化为单栏。
 */
export const sidebarConfig: SidebarConfig = withUserConfig("sidebar", {
	enable: true,
	arrangement: "dual",
	side: "left",
	components: [
		{ type: "profile", enable: true, slot: "top" },
		{ type: "announcement", enable: true, slot: "top", pages: ["home"] },
		{
			type: "categories",
			enable: true,
			slot: "sticky",
			collapseAfter: 5,
			pages: ["home", "archive", "post"],
		},
		{
			type: "tags",
			enable: true,
			slot: "sticky",
			collapseAfter: 8,
			pages: ["home", "archive", "post"],
		},
		{
			type: "stats",
			enable: true,
			slot: "top",
			column: "secondary",
			pages: ["home", "archive", "categories", "tags"],
		},
		{ type: "calendar", enable: true, slot: "top", column: "secondary" },
		{
			type: "toc",
			enable: true,
			slot: "sticky",
			column: "secondary",
			pages: ["post"],
		},
	],
});
