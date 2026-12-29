# Travel History And 15 Year Plan（Lonely Planet 典藏足迹特辑 & 未来 15 年旅行规划）

[![打开历史足迹特辑](https://img.shields.io/badge/%F0%9F%97%BA%EF%B8%8F_%E6%89%93%E5%BC%80%E5%8E%86%E5%8F%B2%E8%B6%B3%E8%BF%B9%E7%89%B9%E8%BE%91-visited__footprint__map-1B5E20?style=for-the-badge)](https://zhang-nagato.github.io/Travel/Travel%20History%20And%2015%20Year%20Plan/visited_footprint_map.html)
[![打开未来15年旅行规划](https://img.shields.io/badge/%E2%9C%88%EF%B8%8F_%E6%89%93%E5%BC%8015%E5%B9%B4%E6%97%85%E8%A1%8C%E8%A7%84%E5%88%92-fifteen__year__plan__map-0D47A1?style=for-the-badge)](https://zhang-nagato.github.io/Travel/Travel%20History%20And%2015%20Year%20Plan/fifteen_year_plan_map.html)

## 🌐 在线交互成品（GitHub Pages）

- **历史足迹典藏特辑（`visited_footprint_map.html`）**：https://zhang-nagato.github.io/Travel/Travel%20History%20And%2015%20Year%20Plan/visited_footprint_map.html
  > Lonely Planet 典藏足迹特辑 · 世界与分区域打卡地图 × 36 座名馆 × 19 次旅居酒店
- **未来 15 年旅行规划（`fifteen_year_plan_map.html`）**：https://zhang-nagato.github.io/Travel/Travel%20History%20And%2015%20Year%20Plan/fifteen_year_plan_map.html
  > Lonely Planet Best in Travel · 未来 15 年旅行规划与深度攻略（2027–2041）

## 📂 目录结构

- `visited_footprint_map.html` — 历史足迹交互式单页成品（自包含地图图层、名馆与酒店档案及内嵌图片）
- `fifteen_year_plan_map.html` — 2027–2041 未来 15 年旅行规划交互式单页成品
- `cutouts/` — 4 幅分区域矢量 SVG 切图（`cutout_china_mainland.svg`、`cutout_yangtze_delta.svg`、`cutout_uk_grandslam.svg`、`cutout_europe_museums.svg`）
- `images/` — 原图（`originals/lp_*.jpg`，13 张）与压缩优化图（`optimized/opt_*.jpg`，13 张）
- `data/` — 全球边界与分区域矢量图层 JSON（`countries-50m.json`、`countries-110m.json`、`c_*.json`、`layer_*.json`、`b64_images.json`）
- `scripts/` — 地图切图、地理数据处理、坐标校验与成品验证脚本（`build_cutouts.py`、`build_geo_json.py`、`prep_maps.py`、`check_coords.py`、`verify_visited.js`）
