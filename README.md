# Travel（旅行与住宿数据可视化项目集）

> [!TIP]
> 在 GitHub 仓库里点击 `.html` 文件默认只会展示代码，请点击下方按钮直接打开**在线可视化交互界面**（支持界面内增删改并自动同步回本仓库）：

[![打开 Hotel Stay Dashboard 可视化看板](https://img.shields.io/badge/%F0%9F%8C%90_%E6%89%93%E5%BC%80%E5%8F%AF%E8%A7%86%E5%8C%96%E7%9C%8B%E6%9D%BF-Hotel_Stay_Dashboard-B08D57?style=for-the-badge)](https://zhang-nagato.github.io/Travel/hotel-stay-dashboard/)
[![打开 Shanghai New Year Itinerary 行程手账](https://img.shields.io/badge/%F0%9F%8C%86_%E6%89%93%E5%BC%80%E8%A1%8C%E7%A8%8B%E6%89%8B%E8%B4%A6-Shanghai_New_Year_Itinerary-283B66?style=for-the-badge)](https://zhang-nagato.github.io/Travel/Shanghai%20New%20Year%20Itinerary/)
[![打开 Travel Review & Plan 全球足迹与规划图集](https://img.shields.io/badge/%F0%9F%8C%8D_%E6%89%93%E5%BC%80%E5%85%A8%E7%90%83%E8%B6%B3%E8%BF%B9%E5%9B%BE%E9%9B%86-Travel_Review_%26_Plan-0052CC?style=for-the-badge)](https://zhang-nagato.github.io/Travel/travel-review-plan/interactive_travel_atlas.html)
[![打开历史足迹特辑](https://img.shields.io/badge/%F0%9F%A7%AD_%E5%85%B8%E8%97%8F%E8%B6%B3%E8%BF%B9%E7%89%B9%E8%BE%91-Visited_Footprint_Map-1B5E20?style=for-the-badge)](https://zhang-nagato.github.io/Travel/Travel%20History%20And%2015%20Year%20Plan/visited_footprint_map.html)
[![打开未来15年旅行规划](https://img.shields.io/badge/%E2%9C%88%EF%B8%8F_15%E5%B9%B4%E6%97%85%E8%A1%8C%E8%A7%84%E5%88%92-15_Year_Plan_Map-0D47A1?style=for-the-badge)](https://zhang-nagato.github.io/Travel/Travel%20History%20And%2015%20Year%20Plan/fifteen_year_plan_map.html)
[![打开项目导航首页](https://img.shields.io/badge/%F0%9F%97%BA%EF%B8%8F_%E9%A1%B9%E7%9B%AE%E5%AF%BC%E8%88%AA%E9%A6%96%E9%A1%B5-Travel_Portal-3D5A45?style=for-the-badge)](https://zhang-nagato.github.io/Travel/)

---

## 🌐 在线可视化入口（GitHub Pages）

- **Hotel Stay Dashboard（个人酒店住宿档案看板）**：https://zhang-nagato.github.io/Travel/hotel-stay-dashboard/
- **Shanghai New Year Itinerary（2026–2027 上海跨年四日慢旅手账）**：https://zhang-nagato.github.io/Travel/Shanghai%20New%20Year%20Itinerary/
- **Travel Review & Plan（全球足迹档案与 19 线深度出行规划）**：https://zhang-nagato.github.io/Travel/travel-review-plan/interactive_travel_atlas.html
- **Travel History And 15 Year Plan — 历史足迹典藏特辑**：https://zhang-nagato.github.io/Travel/Travel%20History%20And%2015%20Year%20Plan/visited_footprint_map.html
- **Travel History And 15 Year Plan — 未来 15 年旅行规划（2027–2041）**：https://zhang-nagato.github.io/Travel/Travel%20History%20And%2015%20Year%20Plan/fifteen_year_plan_map.html
- **项目导航首页**：https://zhang-nagato.github.io/Travel/

---

## 📂 项目清单

### [`hotel-stay-dashboard/`](./hotel-stay-dashboard/) — Hotel Stay Dashboard（个人酒店住宿档案看板）

纯静态交互式个人酒店住宿数据可视化看板（`The Stay Archive`），支持按晚数 / 现金花费 / 入住段数切换度量，并提供总览看板、酒店集团与品牌矩阵探索、多维筛选入住明细，以及 **GitHub 仓库直连自动同步**（在网页可视化界面内新增/修改/删除记录、粘贴 SVG 链接或上传本地图标后自动提交到本仓库 `data/user-state.json`）。

- **可视化入口与说明**：[`README.md`](./hotel-stay-dashboard/README.md)
- **前端页面与核心逻辑**：[`index.html`](./hotel-stay-dashboard/index.html)、[`styles.css`](./hotel-stay-dashboard/styles.css)、[`js/`](./hotel-stay-dashboard/js/)（`app.js`、`charts.js`、`store.js`、`githubSync.js`、`svgIcons.js`）
- **数据文件**：[`data/user-state.json`](./hotel-stay-dashboard/data/user-state.json)（可视化云端同步数据）、[`Stays.xlsx`](./hotel-stay-dashboard/Stays.xlsx)（源 Excel 台账）、[`data/`](./hotel-stay-dashboard/data/)（`staysData.json`、`brandMatrix.json`、`awardsRegistry.json`、`moFanRegistry.json`、`logoManifest.json`、`bundle-data.js`）
- **品牌资产**：[`assets/logos/`](./hotel-stay-dashboard/assets/logos/)（45 个酒店品牌矢量 SVG Logo）与 `assets/custom/`（界面上传的自定义图标）
- **同步与抓取脚本**：[`scripts/`](./hotel-stay-dashboard/scripts/)（`sync_excel.py`、`fetch_logos.py`、`fetch_extra_logos.py`）

---

### [`Shanghai New Year Itinerary/`](./Shanghai%20New%20Year%20Itinerary/) — Shanghai New Year Itinerary（2026–2027 上海跨年四日慢旅手账）

交互式上海跨年四日慢旅 HTML 手账，内置 Leaflet 全域总览地图、每日路线与美食/迪士尼/冬旬板前/Chiikawa 四店打卡攻略、食材与景点图集及行前预约核对清单。

- **可视化入口与说明**：[`README.md`](./Shanghai%20New%20Year%20Itinerary/README.md)
- **核心页面**：[`index.html`](./Shanghai%20New%20Year%20Itinerary/index.html)
- **地图与图片资产**：[`assets/`](./Shanghai%20New%20Year%20Itinerary/assets/)（`leaflet.js`、`leaflet.css`）、[`images/`](./Shanghai%20New%20Year%20Itinerary/images/)（17 张行程与食材配图）

---

### [`travel-review-plan/`](./travel-review-plan/) — Travel Review & Plan（全球足迹档案与 19 线深度出行规划）

涵盖 **54 个已到访地点**、**2 个机场转机枢纽** 与 **19 趟未来独立出行** 的交互式全球足迹图集与深度研究报告，配套 7 幅专题静态地图、地理边界数据与构建脚本。

- **可视化入口与说明**：[`README.md`](./travel-review-plan/README.md)
- **交互式图集页面**：[`interactive_travel_atlas.html`](./travel-review-plan/interactive_travel_atlas.html)
- **深度文字报告**：[`travel_review_and_plan.md`](./travel-review-plan/travel_review_and_plan.md)
- **专题地图**：[`maps/`](./travel-review-plan/maps/)（7 张高分辨率 PNG 专题图）
- **数据与地理底图**：[`data/`](./travel-review-plan/data/)（`travel_data.json` 及 `geo/` 下全球与中国边界 GeoJSON/JSON）
- **照片与前端依赖**：[`assets/`](./travel-review-plan/assets/)（参考摄影与 `PHOTO_CREDITS.json`、`leaflet.js`/`leaflet.css`）
- **构建与校验脚本**：[`scripts/`](./travel-review-plan/scripts/)（数据生成、地图绘制、报告与 HTML 编译及校验脚本）

---

### [`Travel History And 15 Year Plan/`](./Travel%20History%20And%2015%20Year%20Plan/) — Travel History And 15 Year Plan（典藏足迹特辑 & 2027–2041 未来 15 年旅行规划）

Lonely Planet 杂志社论风格的交互式双专题地图成品，包含世界与分区域打卡地图、36 座名馆与 19 次旅居酒店典藏，以及 2027–2041 未来 15 年三阶段深度旅行攻略，并完整归档了矢量切图、地理图层数据、高清配图与构建脚本。

- **可视化入口与说明**：[`README.md`](./Travel%20History%20And%2015%20Year%20Plan/README.md)
- **交互式成品页面**：[`visited_footprint_map.html`](./Travel%20History%20And%2015%20Year%20Plan/visited_footprint_map.html)、[`fifteen_year_plan_map.html`](./Travel%20History%20And%2015%20Year%20Plan/fifteen_year_plan_map.html)
- **矢量切图与图片资产**：[`cutouts/`](./Travel%20History%20And%2015%20Year%20Plan/cutouts/)（4 幅 SVG 分区图）、[`images/`](./Travel%20History%20And%2015%20Year%20Plan/images/)（原图与优化图集）
- **地理数据与构建脚本**：[`data/`](./Travel%20History%20And%2015%20Year%20Plan/data/)（边界与图层 JSON）、[`scripts/`](./Travel%20History%20And%2015%20Year%20Plan/scripts/)（切图、地理处理与校验脚本）
