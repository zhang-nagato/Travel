# 地图数据来源与适用范围

- Natural Earth 1:50m Admin 0 Countries，来源：[Natural Earth 官方项目 GeoJSON](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_countries.geojson)，静态地图使用；`world_50m.geojson`。Natural Earth 为公有领域数据，默认展示其既定实际控制口径，并非各司法辖区一致认可的政治边界。
- Natural Earth 1:110m Admin 0 Countries，来源：[Natural Earth 官方项目 GeoJSON](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson)，离线 HTML 使用；`world_110m.geojson`。作品将台湾图元与中国主体以同色显示，不把 Natural Earth 的分离图元作为主权国家计数。
- 阿里云 DataV：中国省级 `https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json`；`china_provinces.json` 包括台湾、香港、澳门与无名称南海图元。`china_outline.json` 来自 `https://geo.datav.aliyun.com/areas_v3/bound/100000.json`，备查；静态图与中国交互视图使用省级文件。
- 获取日期：2026-12-28。所有数据为原始缓存；世界图使用 Equal Earth 投影，区域视图经纬网近似。南海附图由源数据裁切得到，未进行标准地图审图，不应宣称为官方标准图。行政边界和路线仅供旅行展示，非导航、法律或出版审图依据。
