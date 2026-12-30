/**
 * 技能页数据源（纯内容）。
 * 页面展示与筛选规则由 src/config/skillsConfig.ts 控制。
 */
import type { SkillItem } from "@/types/skillsConfig";

export const skillsData: SkillItem[] = [
	{
		name: "Vibe Coding",
		description: "熟练地使用 Token 以督促 LLM 写代码。",
		icon: "material-symbols:auto-awesome-outline-rounded",
		category: "dev",
		level: "intermediate",
	},
	{
		name: "运维与设备折腾",
		description: "安装并部署系统，刷机，或折腾学校的交互智能白板。",
		icon: "material-symbols:build-outline-rounded",
		category: "desktop",
		level: "intermediate",
	},
	{
		name: "动漫制作技术",
		description: "大学专业。仍在学习中。",
		icon: "material-symbols:palette-outline-rounded",
		category: "study",
		level: "beginner",
	},
];

/** 获取所有技能数据列表 */
export function getSkillsList(): SkillItem[] {
	return skillsData;
}
