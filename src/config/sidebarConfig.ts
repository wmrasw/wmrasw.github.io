import type { SidebarConfig } from "@/types/sidebarConfig";
import { withUserConfig } from "../utils/config-overlay.ts";

/**
 * 侧栏编排：左主栏放资料 / 公告 / 音乐 / 分类 / 标签，右副栏放统计 / 日历 / 目录。
 * 宽屏（≥1280px）三列展示，窄屏自动退化为单栏。
 */
export const sidebarConfig: SidebarConfig = withUserConfig("sidebar", {
	enable: true,
	arrangement: "dual",
	side: "left",
	components: [
		{ type: "profile", enable: true, slot: "top" },
		{ type: "announcement", enable: true, slot: "top", pages: ["home"] },
		{ type: "music", enable: true, slot: "top" },
		{ type: "calendar", enable: true, slot: "top", column: "secondary" },
		{
			type: "githubContributions",
			enable: true,
			slot: "top",
			column: "secondary",
			pages: ["home"],
		},
		{
			type: "toc",
			enable: true,
			slot: "sticky",
			column: "secondary",
			pages: ["post"],
		},
	],
});
