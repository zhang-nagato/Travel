# Travel（旅行与住宿数据可视化项目集）

本仓库收录旅行与酒店住宿相关的数据可视化看板、结构化数据与脚本工具。

## 🌐 在线预览（GitHub Pages）

- **项目导航首页**：https://zhang-nagato.github.io/Travel/
- **Hotel Stay Dashboard（个人酒店住宿档案看板）**：https://zhang-nagato.github.io/Travel/hotel-stay-dashboard/

---

## 📂 项目清单

### [`hotel-stay-dashboard/`](./hotel-stay-dashboard/) — Hotel Stay Dashboard（个人酒店住宿档案看板）

纯静态交互式个人酒店住宿数据可视化看板（`The Stay Archive`），支持按晚数 / 现金花费 / 入住段数切换度量，并提供总览看板、酒店集团与品牌矩阵探索、多维筛选入住明细等功能。

- **前端页面与核心逻辑**：[`index.html`](./hotel-stay-dashboard/index.html)、[`styles.css`](./hotel-stay-dashboard/styles.css)、[`js/`](./hotel-stay-dashboard/js/)（`app.js`、`charts.js`、`store.js`、`svgIcons.js`）
- **数据文件**：[`Stays.xlsx`](./hotel-stay-dashboard/Stays.xlsx)（源 Excel 台账）、[`data/`](./hotel-stay-dashboard/data/)（`staysData.json`、`brandMatrix.json`、`awardsRegistry.json`、`moFanRegistry.json`、`logoManifest.json`、`bundle-data.js`）
- **品牌资产**：[`assets/logos/`](./hotel-stay-dashboard/assets/logos/)（45 个酒店品牌矢量 SVG Logo）
- **同步与抓取脚本**：[`scripts/`](./hotel-stay-dashboard/scripts/)（`sync_excel.py`、`fetch_logos.py`、`fetch_extra_logos.py`）
