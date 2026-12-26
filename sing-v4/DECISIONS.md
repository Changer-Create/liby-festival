# 活动运营控台技术决定

## 2026-12-27 · PowerPoint 转为本机活动图层

现场人员要在导入后改字、换图、穿插互动，并能在断网时放映。整页截图会失去文字和图片的独立编辑能力。控制台沿用普通画面和现有图层，在独立 Worker 中解析文件。解析器由浏览器按需加载，桌面端随应用内嵌。没有运行时 CDN、Office 或转换服务依赖。

- `source/editor/pptworker.js` 根据文稿顺序转换文本、表格、图形与图片，组内对象按坐标变换展开。只解析文稿内容，忽略外链和可执行媒体。复杂图形通过临时 SVG 在图像解码器中栅格化，活动中只保存普通图层和栅格图片。
- `source/editor/powerpoint.js` 按原比例置于当前画布，整批解析结束后才插入。控台沿用既有撤销栈、自动保存和公屏。完全在幻灯片外的对象会被跳过。横跨页边的对象通过 `pptBleed` 保留完整图层并在原页边裁切，避免把页外的排练信息移到公屏上。
- 旧 JSON 与旧草稿不需要迁移。新增的 `pptPage`、`pptWarning`、`pptText`、`frame`、`stretch`、`pptCrop`、`pptBleed` 都是可选字段。旧客户端再次保存时可能丢失这些格式，预览稿请在同一版本中编辑。
- 来源为 [Web-PPT](https://github.com/unStone/web-ppt) 的 `@web-ppt/core` 0.8.0 和 [fflate](https://github.com/101arrowz/fflate) 0.8.2，均为 MIT 许可。许可与构建脚本路径保留在 `console/ppt/engine-0.8.0.js` 文件头。升级时核对许可及版本，更新源文件中的引擎路径，并重建网页和桌面版。

需要重制解析器时，在独立临时目录安装上述两个指定版本和 esbuild 0.28.2，在仓库根目录运行 `node sing-v4/source/ppt/bundle.mjs <临时目录> <esbuild 可执行文件路径>`。日常 Python 构建不需要安装 Node 依赖。
