/**
 * 技能页数据源（纯内容）。
 * 页面展示与筛选规则由 src/config/skillsConfig.ts 控制。
 */
import type { SkillItem } from "@/types/skillsConfig";

export const skillsData: SkillItem[] = [
	{
		name: "JavaScript",
		description: "在 ExtraNCM 插件生态和 OpenWrt LuCI 插件里写脚本与交互。",
		icon: "simple-icons:javascript",
		category: "script",
		level: "intermediate",
	},
	{
		name: "Python",
		description: "写离线 Windows 小工具和自动化脚本，比如 LibreLions。",
		icon: "simple-icons:python",
		category: "script",
		level: "intermediate",
	},
	{
		name: "Node.js",
		description: "折腾项目构建、插件工具链和一些小脚本。",
		icon: "simple-icons:nodedotjs",
		category: "script",
		level: "intermediate",
	},
	{
		name: "HTML / CSS",
		description: "写页面、调样式，也顺手维护这个新主页。",
		icon: "simple-icons:html5",
		category: "script",
		level: "intermediate",
	},
	{
		name: "Electron / WebView2",
		description: "在 ExtraNCM 里接触桌面端注入、WebView2 和插件加载。",
		icon: "simple-icons:electron",
		category: "desktop",
		level: "intermediate",
	},
	{
		name: "Windows 桌面工具",
		description: "做一些 Windows 上的离线小工具，偶尔研究安装包和配置格式。",
		icon: "simple-icons:windows",
		category: "desktop",
		level: "intermediate",
	},
	{
		name: "OpenWrt / LuCI",
		description: "给校园网 Dr.COM 自动登录写过一个 LuCI 插件，还在继续折腾。",
		icon: "simple-icons:openwrt",
		category: "desktop",
		level: "beginner",
	},
	{
		name: "Git / GitHub",
		description: "管理开源项目、发布 Release，也用 GitHub Actions 部署这个站点。",
		icon: "simple-icons:git",
		category: "tooling",
		level: "intermediate",
	},
];

/** 获取所有技能数据列表 */
export function getSkillsList(): SkillItem[] {
	return skillsData;
}
