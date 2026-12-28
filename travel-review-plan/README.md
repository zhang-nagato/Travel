# 全球足迹档案与 19 线深度出行规划

记录 **54 个已到访地点**、**2 个仅机场转机枢纽** 与 **19 趟未来独立出行** 的旅行回顾与规划项目，包含交互式地图网页、Markdown 深度报告、7 张专题地图、地理底图数据、摄影署名及可复现构建脚本。

- **在线交互图集（GitHub Pages）**：https://zhang-nagato.github.io/Travel/travel-review-plan/interactive_travel_atlas.html
- **深度报告**：[`travel_review_and_plan.md`](./travel_review_and_plan.md)

## 目录结构

- `interactive_travel_atlas.html` — 交互式全球足迹与 19 线出行规划图集（内置 Leaflet 地图工作室、图层筛选、城市搜索、逐日攻略与图集）
- `travel_review_and_plan.md` — 完整图文回顾与未来五年出行规划报告
- `maps/` — 7 幅高分辨率专题地图 PNG（世界足迹、中国内地与香港、台湾与东亚、英国四国、欧洲、未来蓝图、季节矩阵与五年规划）
- `assets/photos/` — 目的地参考摄影与署名元数据（`PHOTO_CREDITS.json`）
- `assets/vendor/` — 本地化 Leaflet 静态资源
- `data/` — `travel_data.json` 结构化数据及 `geo/` 地理边界数据与来源说明（`SOURCES.md`）
- `scripts/` — 数据构建、地图绘制、报告与交互图集编译及校验脚本
