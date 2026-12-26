# 控台内置网页字体

下列字体只通过 `@font-face` 供控台及公屏使用，桌面版也从本地资源读取，无需安装到系统。每款字体均按 SIL Open Font License 1.1 分发，随附上游版权、保留名称和授权说明。

| 控台名称 | 上游文件或发布版本 | 随附许可 |
| --- | --- | --- |
| 得意黑 | [Smiley Sans v2.0.1](https://github.com/atelier-anchor/smiley-sans/releases/tag/v2.0.1) 的 `SmileySans-Oblique.ttf.woff2` | [LICENSE](smiley-sans-OFL.txt) |
| Noto Serif SC | [Google Fonts 2.003](https://github.com/google/fonts/tree/main/ofl/notoserifsc) 的 `NotoSerifSC[wght].ttf`，保留 200 至 900 的可变字重 | [OFL](noto-serif-sc-OFL.txt) |
| 站酷庆科黄油体 | [Google Fonts 1.000](https://github.com/google/fonts/tree/main/ofl/zcoolqingkehuangyou) 的 `ZCOOLQingKeHuangYou-Regular.ttf` | [OFL](zcool-qingke-huangyou-OFL.txt) |
| 霞鹜文楷 · 轻便版 | [LXGW WenKai Lite v1.530](https://github.com/lxgw/LxgwWenKai-Lite/releases/tag/v1.530) 的 `LXGWWenKaiLite-Regular.ttf`，仅作为网页字体提供 | [OFL 及附加许可](lxgw-wenkai-lite-OFL.txt) |
| 志莽行书 | [Google Fonts 2.001](https://github.com/google/fonts/tree/main/ofl/zhimangxing) 的 `ZhiMangXing-Regular.ttf` | [OFL](zhi-mang-xing-OFL.txt) |

得意黑沿用发布包中的 WOFF2 文件。其余四款用 FontTools 4.69.1 的 `fontTools.ttLib.woff2.compress` 和 Brotli 1.2.1 将上游 TTF 转为 WOFF2，未裁剪字符或改动字形设计。更新资源时请同步保留对应授权文件，核对字符映射、字形数和字体名称，并验证编排端及公屏的显示。

原有四款内置字体在上一级目录的 `type-*.css` 中，许可见 [FONT-LICENSE.txt](../FONT-LICENSE.txt)。
