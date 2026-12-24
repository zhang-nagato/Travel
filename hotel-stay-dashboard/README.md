# The Stay Archive · 个人酒店住宿档案可视化看板

> [!TIP]
> GitHub 仓库文件页点击 `index.html` 仅显示源码。请点击下方按钮直接进入**在线可视化交互界面**：

[![打开在线可视化看板](https://img.shields.io/badge/%F0%9F%8C%90_%E6%89%93%E5%BC%80%E5%9C%A8%E7%BA%BF%E5%8F%AF%E8%A7%86%E5%8C%96%E7%9C%8B%E6%9D%BF-Hotel_Stay_Dashboard-B08D57?style=for-the-badge)](https://zhang-nagato.github.io/Travel/hotel-stay-dashboard/)

**直达地址**：https://zhang-nagato.github.io/Travel/hotel-stay-dashboard/

---

## ✨ 可视化编辑与 GitHub 自动同步

在可视化界面中支持直接**新增 / 修改 / 删除入住记录、编辑酒店荣誉、粘贴 SVG/PNG 品牌 Logo 链接、上传本地图标以及点亮品牌/折扇护照**，并自动同步回本仓库：

1. 点击可视化界面右上角的 **「GitHub 同步」** 按钮。
2. 在弹窗中填入仅授权本仓库 (`zhang-nagato/Travel`) 且仅有 `Contents: Read and write` 权限的 **Fine-grained Personal Access Token**（Token 仅保存在你自己浏览器的本地存储中，不会提交到仓库）。
3. 点击 **「测试连接并保存」** 后：
   - 每次增删改都会自动防抖 1.5 秒并提交到 [`data/user-state.json`](./data/user-state.json)；
   - 上传的本地图片会作为真实文件提交到 `assets/custom/`；
   - 任意设备刷新页面时自动通过 GitHub API 直读最新数据（绕过 GitHub Pages 静态缓存延迟）。

---

## 📂 目录结构

- `index.html` / `styles.css`：看板主页面与样式
- `js/store.js`：状态管理、交叉筛选、本地持久化与变更订阅
- `js/githubSync.js`：GitHub Contents API 实时读写、自动防抖提交与图标上传引擎
- `js/app.js` / `js/charts.js` / `js/svgIcons.js`：交互视图、图表与品牌矢量图标系统
- `data/user-state.json`：可视化界面的云端同步数据文件（入住记录、心愿单、荣誉、自定义图标与点亮状态）
- `data/bundle-data.js` / `Stays.xlsx`：Excel 源数据与离线快照
- `assets/logos/` & `assets/custom/`：官方与自定义品牌 SVG/PNG 图标资产
